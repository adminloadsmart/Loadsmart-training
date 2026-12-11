import { Chip } from '@/components/post-as-shipper/load-form/Chip';
import { FieldLabel } from '@/components/post-as-shipper/load-form/FieldLabel';
import { StageSection } from '@/components/post-as-shipper/load-form/StageSection';
import { Textarea } from '@/components/ui/textarea';
import {
  NOTE_MAX_LENGTH,
  POST_LOAD_COPY,
  QUICK_NOTES,
} from '@/data/post-load-form-content';
import type { FormSectionProps } from '@/types/components/post-load-form';

export function NoteSection({ form, onChange }: FormSectionProps) {
  // A quick note adds its line to the note, or removes it when already there.
  const toggleQuickNote = (text: string) => {
    const lines = form.note.split('\n').filter(Boolean);
    const next = lines.includes(text)
      ? lines.filter((line) => line !== text)
      : [...lines, text];
    onChange({ note: next.join('\n').slice(0, NOTE_MAX_LENGTH) });
  };

  return (
    <StageSection
      label={POST_LOAD_COPY.noteSection}
      description={POST_LOAD_COPY.noteDescription}
      last
    >
      <div className="flex flex-wrap gap-2">
        {QUICK_NOTES.map((text) => (
          <Chip
            key={text}
            label={text}
            selected={form.note.split('\n').includes(text)}
            onClick={() => toggleQuickNote(text)}
          />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <FieldLabel>{POST_LOAD_COPY.noteLabel}</FieldLabel>
        <Textarea
          value={form.note}
          maxLength={NOTE_MAX_LENGTH}
          rows={4}
          aria-label={POST_LOAD_COPY.noteLabel}
          onChange={(event) => onChange({ note: event.target.value })}
          className="min-h-[96px] rounded-[10px] border-[#CBD5E1] bg-white"
        />
        <p className="text-[11.5px] text-muted-foreground">
          {form.note.length} of {NOTE_MAX_LENGTH}
        </p>
      </div>
    </StageSection>
  );
}
