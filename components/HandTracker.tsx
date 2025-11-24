import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { Camera, Scan, Eye } from 'lucide-react';
import { InteractionMode } from '../types';

interface HandTrackerProps {
  onUpdate: (deltaX: number, deltaY: number, zoomDelta: number, mode: InteractionMode) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Refs for tracking movement logic
  const lastX = useRef<number>(0);
  const lastY = useRef<number>(0);
  const lastDist = useRef<number>(0);

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });

        setIsLoaded(true);
        startWebcam();
      } catch (err) {
        setError("Failed to load AI Vision: " + err);
      }
    };

    const startWebcam = async () => {
      if (videoRef.current && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480 } 
          });
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener('loadeddata', predictWebcam);
        } catch (err) {
          setError("Camera permission denied.");
        }
      }
    };

    const predictWebcam = () => {
      if (!handLandmarker || !videoRef.current || !canvasRef.current) return;
      
      const startTimeMs = performance.now();
      const results = handLandmarker.detectForVideo(videoRef.current, startTimeMs);
      
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        const drawingUtils = new DrawingUtils(ctx);
        
        let mode = InteractionMode.IDLE;
        let dX = 0;
        let dY = 0;
        let dZoom = 0;

        if (results.landmarks) {
          for (const landmarks of results.landmarks) {
            drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: "#00FFFF", lineWidth: 2 });
            drawingUtils.drawLandmarks(landmarks, { color: "#FFFFFF", radius: 3 });
          }

          if (results.landmarks.length === 1) {
            // One hand: Rotation Logic
            const hand = results.landmarks[0];
            const thumbTip = hand[4];
            const indexTip = hand[8];
            const distance = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
            
            // "Pinch" detection (threshold might need tuning)
            const isPinching = distance < 0.1; 

            if (isPinching) {
              mode = InteractionMode.ROTATING;
              // Coordinates are normalized 0-1. Invert X for mirroring feel.
              const currentX = 1 - indexTip.x; 
              const currentY = indexTip.y;

              if (lastX.current !== 0 && lastY.current !== 0) {
                 dX = (currentX - lastX.current) * 4; // Multiplier for sensitivity
                 dY = (currentY - lastY.current) * 4;
              }
              
              lastX.current = currentX;
              lastY.current = currentY;
            } else {
              lastX.current = 0;
              lastY.current = 0;
            }

          } else if (results.landmarks.length === 2) {
            // Two hands: Zoom Logic
            mode = InteractionMode.ZOOMING;
            const hand1 = results.landmarks[0][9]; // Middle finger knuckle
            const hand2 = results.landmarks[1][9];
            
            const currentDist = Math.hypot(hand1.x - hand2.x, hand1.y - hand2.y);
            
            if (lastDist.current !== 0) {
              dZoom = (currentDist - lastDist.current) * 3;
            }
            lastDist.current = currentDist;
            
            // Reset rotation tracking
            lastX.current = 0;
            lastY.current = 0;
          } else {
             lastDist.current = 0;
             lastX.current = 0;
             lastY.current = 0;
          }
        }
        
        onUpdate(dX, dY, dZoom, mode);
      }
      
      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    setupMediaPipe();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (videoRef.current && videoRef.current.srcObject) {
         const stream = videoRef.current.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
      }
      if (handLandmarker) handLandmarker.close();
    };
  }, [onUpdate]);

  return (
    <div className="relative group">
       {/* Futuristic Border */}
       <div className="absolute inset-0 border border-cyan-500/30 rounded-lg pointer-events-none group-hover:border-cyan-400 transition-colors"></div>
       <div className="absolute top-0 left-0 bg-cyan-500/20 px-2 py-1 text-[10px] text-cyan-200 uppercase tracking-widest font-mono rounded-br-lg backdrop-blur-sm">
         Optical Sensors
       </div>

      {!isLoaded && !error && (
        <div className="flex items-center justify-center w-48 h-36 bg-black/50 rounded-lg">
          <Scan className="w-6 h-6 text-cyan-500 animate-pulse" />
        </div>
      )}
      
      {error && (
        <div className="flex flex-col items-center justify-center w-48 h-36 bg-red-900/20 rounded-lg text-red-400 text-xs p-2 text-center">
          <Eye className="w-4 h-4 mb-2" />
          {error}
        </div>
      )}

      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className="w-48 h-36 object-cover rounded-lg opacity-80"
        style={{ transform: 'scaleX(-1)' }} // Mirror locally
      />
      <canvas 
        ref={canvasRef} 
        width={640} 
        height={480} 
        className="absolute top-0 left-0 w-48 h-36 object-cover pointer-events-none rounded-lg"
        style={{ transform: 'scaleX(-1)' }} // Mirror canvas too
      />
    </div>
  );
};

export default HandTracker;