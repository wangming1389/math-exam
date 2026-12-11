import type { ExamConfiguration } from "../domain/exam";
import { SwitchField } from "@/shared/components/form-controls";

type ShuffleConfiguration = Pick<ExamConfiguration, "shuffleQuestions" | "shuffleOptions">;

export function ShuffleSettings({
  value,
  onChange,
  disabled,
}: {
  value: ShuffleConfiguration;
  onChange: (patch: Partial<ShuffleConfiguration>) => void;
  disabled: boolean;
}) {
  return (
    <>
      <SwitchField
        label="Xáo trộn thứ tự câu"
        description="Đảo trong từng phần; giữ các ý chung câu/bài đi cùng nhau. Giữ số câu gốc để không sai dẫn chiếu."
        checked={value.shuffleQuestions}
        onChange={(shuffleQuestions) => onChange({ shuffleQuestions })}
        disabled={disabled}
      />
      <SwitchField
        label="Xáo trộn đáp án A/B/C/D"
        description="Chỉ bật khi phương án không dẫn chiếu vị trí A, B, C, D. Không đảo các ý đúng/sai."
        checked={value.shuffleOptions}
        onChange={(shuffleOptions) => onChange({ shuffleOptions })}
        disabled={disabled}
      />
    </>
  );
}
