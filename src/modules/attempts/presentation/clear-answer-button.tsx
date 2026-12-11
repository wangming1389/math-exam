export function ClearAnswerButton({ onClear }: { onClear: () => void }) {
  return (
    <button type="button" className="clear-answer" onClick={onClear}>
      Xóa câu trả lời
    </button>
  );
}
