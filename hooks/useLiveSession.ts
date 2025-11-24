import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, base64ToUint8Array, decodeAudioData } from '../utils/audioUtils';
import { Scenario } from '../types';

interface UseLiveSessionProps {
  onDisconnect: () => void;
}

export function useLiveSession({ onDisconnect }: UseLiveSessionProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [volume, setVolume] = useState(0);

  // Audio Context Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  
  // Session Refs
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const analyserRef = useRef<AnalyserNode | null>(null);
  
  // Connection Race Condition handling
  const connectionIdRef = useRef(0);
  
  // Clean up function to stop everything
  const cleanup = useCallback(() => {
    console.log('Cleaning up session resources...');
    
    // Stop Microphone Stream
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }

    // Stop Input Processing
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (inputAudioContextRef.current) {
        inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
    }

    // Stop Output Playing
    audioSourcesRef.current.forEach(source => {
        try { source.stop(); } catch (e) {}
    });
    audioSourcesRef.current.clear();
    
    if (outputAudioContextRef.current) {
        outputAudioContextRef.current.close();
        outputAudioContextRef.current = null;
    }

    // Close Gemini Session
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => {
            try { session.close(); } catch(e) { console.warn("Error closing session", e)}
        });
        sessionPromiseRef.current = null;
    }

    setIsConnected(false);
    nextStartTimeRef.current = 0;
  }, []);

  const disconnect = useCallback(() => {
    cleanup();
    onDisconnect();
  }, [cleanup, onDisconnect]);

  const connect = useCallback(async (scenario: Scenario) => {
    // Increment ID to invalidate any pending previous connection attempts
    const myConnectionId = ++connectionIdRef.current;

    // Always cleanup previous state before starting new
    cleanup();
    
    setIsError(false);
    setErrorMessage('');

    try {
      // 0. Validate API Key
      // strictly check window.process for runtime injection support
      const apiKey = (window as any).process?.env?.API_KEY || process.env.API_KEY;
      
      if (!apiKey) {
        throw new Error("API_KEY not found in environment. If running locally, please check index.html to set your key.");
      }

      // 1. Get Microphone Access FIRST
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Your browser does not support audio recording.");
      }

      // This prompt must happen before we create AudioContexts in some browsers
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Check if this connection attempt has been superseded by a newer one
      if (myConnectionId !== connectionIdRef.current) {
          stream.getTracks().forEach(t => t.stop());
          return;
      }
      
      mediaStreamRef.current = stream;

      // 2. Initialize Audio Contexts
      const AudioContextConstructor = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioContextConstructor({ sampleRate: 16000 });
      const outputCtx = new AudioContextConstructor({ sampleRate: 24000 });
      
      // Mobile Safari fix: Context state is often 'suspended'
      if (outputCtx.state === 'suspended') {
        await outputCtx.resume();
      }

      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      // 3. Setup Analyser for Visuals
      const analyser = outputCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const outputGain = outputCtx.createGain();
      outputGain.connect(analyser);
      analyser.connect(outputCtx.destination);

      // 4. Initialize Gemini Client
      const ai = new GoogleGenAI({ apiKey });
      
      // 5. Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: scenario.voiceName } }
            },
            systemInstruction: scenario.systemInstruction,
        },
        callbacks: {
            onopen: () => {
                // Check for cancellation
                if (myConnectionId !== connectionIdRef.current) return;

                console.log('Gemini Live Session Opened');
                setIsConnected(true);
                
                // Start Input Streaming
                const source = inputCtx.createMediaStreamSource(stream);
                const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                scriptProcessorRef.current = processor;

                processor.onaudioprocess = (e) => {
                    // Check for cancellation or cleanup
                    if (myConnectionId !== connectionIdRef.current) return;
                    if (!inputAudioContextRef.current) return;

                    const inputData = e.inputBuffer.getChannelData(0);
                    const pcmBlob = createPcmBlob(inputData);
                    
                    // Send to Gemini
                    sessionPromise.then(session => {
                        session.sendRealtimeInput({ media: pcmBlob });
                    });
                };

                source.connect(processor);
                processor.connect(inputCtx.destination);
            },
            onmessage: async (message: LiveServerMessage) => {
                 if (myConnectionId !== connectionIdRef.current) return;

                // Handle Audio Output
                const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                if (audioData && outputAudioContextRef.current) {
                    const ctx = outputAudioContextRef.current;
                    const audioBuffer = await decodeAudioData(
                        base64ToUint8Array(audioData),
                        ctx,
                        24000
                    );

                    // Scheduler Logic
                    const now = ctx.currentTime;
                    // If nextStartTime is in the past, reset it to now
                    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, now);
                    
                    const source = ctx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputGain); // Connect to gain->analyser->dest

                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;

                    audioSourcesRef.current.add(source);
                    source.onended = () => {
                        audioSourcesRef.current.delete(source);
                    };
                }

                // Handle Interruptions
                if (message.serverContent?.interrupted) {
                    console.log('Interrupted!');
                    audioSourcesRef.current.forEach(s => s.stop());
                    audioSourcesRef.current.clear();
                    nextStartTimeRef.current = 0;
                }
            },
            onclose: () => {
                console.log('Gemini Live Session Closed');
                if (myConnectionId === connectionIdRef.current) {
                   setIsConnected(false);
                }
            },
            onerror: (err) => {
                console.error('Gemini Live Session Error', err);
                if (myConnectionId === connectionIdRef.current) {
                   cleanup();
                   setIsError(true);
                   setErrorMessage(err.message || "Connection error");
                }
            }
        }
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (err: any) {
        console.error("Setup failed", err);
        // Only report error if we are still the active connection attempt
        if (myConnectionId === connectionIdRef.current) {
            cleanup();
            setIsError(true);
            
            // Helpful error messages for common permission issues
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.message.includes('Permission denied')) {
                setErrorMessage("Microphone access denied. Please allow microphone access in your browser settings.");
            } else {
                setErrorMessage(err.message || "Failed to initialize audio or connection.");
            }
        }
    }
  }, [cleanup]);

  // Animation Frame for Volume Visualization
  useEffect(() => {
    let animationFrameId: number;
    
    const updateVolume = () => {
        if (analyserRef.current && isConnected) {
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
            analyserRef.current.getByteFrequencyData(dataArray);
            
            // Calculate average volume
            let sum = 0;
            for(let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            setVolume(avg);
        } else {
            setVolume(0);
        }
        animationFrameId = requestAnimationFrame(updateVolume);
    };

    updateVolume();
    return () => cancelAnimationFrame(animationFrameId);
  }, [isConnected]);

  return {
    connect,
    disconnect,
    isConnected,
    isError,
    errorMessage,
    volume
  };
}