import { useRef, useState, useEffect, useCallback, type CSSProperties } from 'react';
import SignatureCanvas from './components/SignatureCanvas';
import ActionButtons from './components/ActionButtons';

interface SignatureCanvasRef {
  clearCanvas: () => void;
  getSignatureData: () => string;
}

interface ViewportSize {
  /** 逻辑横屏宽度 */
  width: number;
  /** 逻辑横屏高度 */
  height: number;
  /** 设备是否处于竖屏（需整体旋转 90°） */
  isPortrait: boolean;
}

/** 顶部提示条高度（旋转后落在右侧） */
const TIP_BAR_HEIGHT = 40;
/** 底部按钮条高度（旋转后落在左侧） */
const ACTION_BAR_HEIGHT = 80;

function measureViewport(): ViewportSize {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isPortrait = vh >= vw;
  return {
    width: isPortrait ? vh : vw,
    height: isPortrait ? vw : vh,
    isPortrait,
  };
}

export default function App() {
  const [hasSignature, setHasSignature] = useState(false);
  const [viewport, setViewport] = useState<ViewportSize>(measureViewport);
  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);

  const updateViewport = useCallback(() => {
    setViewport(measureViewport());
  }, []);

  useEffect(() => {
    updateViewport();
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, [updateViewport]);

  const handleClear = () => {
    signatureCanvasRef.current?.clearCanvas();
  };

  const handleConfirm = () => {
    const signatureData = signatureCanvasRef.current?.getSignatureData();
    if (signatureData) {
      alert('签名提交成功！');
      console.log('签名数据:', signatureData);
    }
  };

  // 竖屏：按横屏尺寸正常渲染，再整体旋转 90°；真横屏则不旋转
  const stageStyle: CSSProperties = viewport.isPortrait
    ? {
        position: 'fixed',
        width: viewport.width,
        height: viewport.height,
        top: 0,
        left: viewport.height,
        transform: 'rotate(90deg)',
        transformOrigin: 'top left',
      }
    : {
        position: 'fixed',
        width: viewport.width,
        height: viewport.height,
        top: 0,
        left: 0,
        transform: 'none',
      };

  // 旋转前：上提示 / 中签名 / 下按钮
  // 旋转后：右提示 / 中签名 / 左按钮
  return (
    <div className="flex flex-col bg-gray-100 overflow-hidden" style={stageStyle}>
      <div
        className="flex-shrink-0 bg-gradient-to-b from-orange-50 to-white flex items-center justify-center"
        style={{ height: TIP_BAR_HEIGHT }}
      >
        <span className="text-orange-400 text-xs font-medium">请在白框内进行签名</span>
      </div>

      <SignatureCanvas
        ref={signatureCanvasRef}
        onSignatureChange={setHasSignature}
        isPortraitRotated={viewport.isPortrait}
        stageHeight={viewport.height}
        tipBarHeight={TIP_BAR_HEIGHT}
      />

      <div
        className="flex-shrink-0 bg-white border-t border-gray-100 flex items-center justify-center"
        style={{ height: ACTION_BAR_HEIGHT }}
      >
        <ActionButtons
          onClear={handleClear}
          onConfirm={handleConfirm}
          hasSignature={hasSignature}
        />
      </div>
    </div>
  );
}
