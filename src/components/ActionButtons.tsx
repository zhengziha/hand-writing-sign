interface ActionButtonsProps {
  onClear: () => void;
  onConfirm: () => void;
  hasSignature: boolean;
}

export default function ActionButtons({ onClear, onConfirm, hasSignature }: ActionButtonsProps) {
  return (
    <div className="flex flex-row gap-4">
      <button
        onClick={onClear}
        className="h-10 min-w-[4.5rem] px-6 bg-blue-50 text-blue-600 rounded-full font-medium text-sm transition-all hover:bg-blue-100 active:scale-95 flex items-center justify-center"
      >
        清除
      </button>
      <button
        onClick={onConfirm}
        disabled={!hasSignature}
        className={`h-10 min-w-[4.5rem] px-6 rounded-full font-medium text-sm transition-all active:scale-95 flex items-center justify-center ${
          hasSignature
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        确认
      </button>
    </div>
  );
}
