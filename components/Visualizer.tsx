import React, { useRef, useEffect } from 'react';

interface VisualizerProps {
  volume: number; // 0 to 255
  active: boolean;
  accentColor: string;
}

const Visualizer: React.FC<VisualizerProps> = ({ volume, active, accentColor }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Smooth volume transition
  const smoothVol = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const render = () => {
        // Smooth out the input volume
        const target = active ? volume : 5; // Idle breathing 5
        smoothVol.current += (target - smoothVol.current) * 0.1;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const baseRadius = 70; // Slightly larger for cleaner look
        // Radius fluctuates with volume
        const radius = baseRadius + (smoothVol.current * 0.6);

        // Glow
        const gradient = ctx.createRadialGradient(centerX, centerY, baseRadius * 0.6, centerX, centerY, radius * 1.6);
        gradient.addColorStop(0, accentColor);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Core Circle - slightly off-white for warmth
        ctx.fillStyle = '#fafaf9'; 
        ctx.beginPath();
        ctx.arc(centerX, centerY, 12, 0, Math.PI * 2);
        ctx.fill();

        // Ripples
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.5; // Thinner lines for elegance
        for (let i = 0; i < 3; i++) {
            const rippleRadius = radius + (i * 25) + (Math.sin(Date.now() / 800 + i) * 6);
            ctx.beginPath();
            ctx.arc(centerX, centerY, rippleRadius, 0, Math.PI * 2);
            ctx.stroke();
            // Smoother fade out
            ctx.globalAlpha = Math.max(0, 0.6 - (rippleRadius / (canvas.width / 2)));
        }
        ctx.globalAlpha = 1;

        animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, [volume, active, accentColor]);

  return (
    <canvas 
        ref={canvasRef} 
        width={400} 
        height={400} 
        className="w-full h-full max-w-[400px] max-h-[400px]"
    />
  );
};

export default Visualizer;