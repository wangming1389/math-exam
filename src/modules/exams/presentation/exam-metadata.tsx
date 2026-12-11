/** Display academic details on separate lines, without school provenance or dot separators. */
export function ExamMetadata({ subtitle }: { subtitle: string }) {
  const details = subtitle
    .split(/[·•]/)
    .map((part) => part.trim())
    .filter(
      (part) =>
        part &&
        !/\bTHCS\b|\bTHPT\b|trường|sở\s*(?:gd|giáo dục)|phòng\s*(?:gd|giáo dục)/i.test(part),
    );
  if (!details.length) return null;
  return (
    <p className="exam-subtitle">
      {details.map((detail, index) => (
        <span key={index}>{detail}</span>
      ))}
    </p>
  );
}
