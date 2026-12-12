import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Combobox, Field, FormRow, Input, Textarea } from '../../components/ui/Field.jsx';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const unique = (list) => [...new Set(list.filter(Boolean))];

// Form một mục Q&A: câu hỏi, danh mục, câu trả lời
export default function DocumentForm({ doc, onSave, onCancel }) {
  const { data } = useData();
  const [form, setForm] = useState({ type: 'qa', title: '', category: '', content: '', ...doc });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const submit = (ev) => {
    ev.preventDefault();
    if (!form.title.trim()) return;
    onSave({ ...form, id: form.id || `doc-${Date.now()}`, title: form.title.trim(), category: form.category.trim(), updatedAt: todayDate() });
  };

  return (
    <FormRow onSubmit={submit}>
      <Field label="Question" className="basis-full"><Input required {...bind('title')} /></Field>
      <Field label="Category" className="basis-full">
        <Combobox options={unique(data.documents.map((d) => d.category))} {...bind('category')} />
      </Field>
      <Field label="Answer" className="basis-full"><Textarea rows={10} {...bind('content')} /></Field>
      <Button type="submit" variant="primary">Save</Button>
      <Button onClick={onCancel}>Cancel</Button>
    </FormRow>
  );
}
