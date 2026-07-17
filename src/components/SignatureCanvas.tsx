import { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';

interface SignatureCanvasRef {
  clearCanvas: () => void;
  getSignatureData: () => string;
}

interface SignatureCanvasProps {
  onSignatureChange: (hasSignature: boolean) => void;
  /** 竖屏强制旋转时，触摸坐标需做反向映射 */
  isPortraitRotated: boolean;
  stageHeight: number;
  tipBarHeight: number;
}

const SignatureCanvas = forwardRef(function SignatureCanvas(
  {
    onSignatureChange,
    isPortraitRotated,
    stageHeight,
    tipBarHeight,
  }: SignatureCanvasProps,
  ref: React.ForwardedRef<SignatureCanvasRef>,
) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const [, setHasSignature] = useState(false);

    const getCanvasContext = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      return canvas.getContext('2d');
    }, []);

    /** 将屏幕坐标转为 canvas 逻辑坐标 */
    const getLocalPoint = useCallback(
      (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        if (isPortraitRotated) {
          // rotate(90deg) + origin top left + left:stageHeight：
          // stageX = clientY, stageY = stageHeight - clientX
          // canvas 在提示条下方，且横向铺满
          return {
            x: clientY,
            y: stageHeight - clientX - tipBarHeight,
          };
        }

        const rect = canvas.getBoundingClientRect();
        return {
          x: clientX - rect.left,
          y: clientY - rect.top,
        };
      },
      [isPortraitRotated, stageHeight, tipBarHeight],
    );

    const resizeCanvas = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;

      const dpr = window.devicePixelRatio || 1;
      const imageData = canvas.toDataURL();

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;

        if (imageData !== 'data:,') {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0, width, height);
          };
          img.src = imageData;
        }
      }
    }, []);

    const startDrawing = useCallback(
      (clientX: number, clientY: number) => {
        isDrawingRef.current = true;
        const ctx = getCanvasContext();
        if (!ctx) return;

        const { x, y } = getLocalPoint(clientX, clientY);
        ctx.beginPath();
        ctx.moveTo(x, y);
      },
      [getCanvasContext, getLocalPoint],
    );

    const draw = useCallback(
      (clientX: number, clientY: number) => {
        if (!isDrawingRef.current) return;
        const ctx = getCanvasContext();
        if (!ctx) return;

        const { x, y } = getLocalPoint(clientX, clientY);
        ctx.lineTo(x, y);
        ctx.stroke();
        setHasSignature(true);
        onSignatureChange(true);
      },
      [getCanvasContext, getLocalPoint, onSignatureChange],
    );

    const stopDrawing = useCallback(() => {
      isDrawingRef.current = false;
      const ctx = getCanvasContext();
      if (ctx) {
        ctx.closePath();
      }
    }, [getCanvasContext]);

    const clearCanvas = useCallback(() => {
      const canvas = canvasRef.current;
      const ctx = getCanvasContext();
      if (!canvas || !ctx) return;

      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      setHasSignature(false);
      onSignatureChange(false);
    }, [getCanvasContext, onSignatureChange]);

    const getSignatureData = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return '';
      return canvas.toDataURL('image/png');
    }, []);

    useImperativeHandle(ref, () => ({
      clearCanvas,
      getSignatureData,
    }));

    useEffect(() => {
      resizeCanvas();
    }, [resizeCanvas, stageHeight, isPortraitRotated]);

    useEffect(() => {
      window.addEventListener('resize', resizeCanvas);
      window.addEventListener('orientationchange', resizeCanvas);
      return () => {
        window.removeEventListener('resize', resizeCanvas);
        window.removeEventListener('orientationchange', resizeCanvas);
      };
    }, [resizeCanvas]);

    // React 合成 touch 事件是 passive，无法 preventDefault；改用原生非 passive 监听
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const onTouchStart = (e: TouchEvent) => {
        e.preventDefault();
        const touch = e.touches[0];
        startDrawing(touch.clientX, touch.clientY);
      };

      const onTouchMove = (e: TouchEvent) => {
        e.preventDefault();
        const touch = e.touches[0];
        draw(touch.clientX, touch.clientY);
      };

      const onTouchEnd = (e: TouchEvent) => {
        e.preventDefault();
        stopDrawing();
      };

      canvas.addEventListener('touchstart', onTouchStart, { passive: false });
      canvas.addEventListener('touchmove', onTouchMove, { passive: false });
      canvas.addEventListener('touchend', onTouchEnd, { passive: false });
      canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });

      return () => {
        canvas.removeEventListener('touchstart', onTouchStart);
        canvas.removeEventListener('touchmove', onTouchMove);
        canvas.removeEventListener('touchend', onTouchEnd);
        canvas.removeEventListener('touchcancel', onTouchEnd);
      };
    }, [startDrawing, draw, stopDrawing]);

    const handleMouseDown = (e: React.MouseEvent) => {
      startDrawing(e.clientX, e.clientY);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
      draw(e.clientX, e.clientY);
    };

    const handleMouseUp = () => {
      stopDrawing();
    };

    const handleMouseLeave = () => {
      stopDrawing();
    };

    return (
      <div className="relative flex-1 w-full min-h-0 bg-white overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair touch-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />
      </div>
    );
});

SignatureCanvas.displayName = 'SignatureCanvas';

export default SignatureCanvas;
