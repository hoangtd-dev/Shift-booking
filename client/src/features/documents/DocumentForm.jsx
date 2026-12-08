import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, FormRow, Input, Textarea } from '../../components/ui/Field.jsx';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const unique = (list) => [...new Set(list.filter(Boolean))];

export default function DocumentForm({ doc, onSave, onCancel }) {
  const { data } = useData();
  const [form, setForm] = useState({ title: '', category: '', subcategory: '', content: '', ...doc });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const submit = (ev) => {
    ev.preventDefault();
    if (!form.title.trim()) return;
    onSave({
      ...form,
      id: form.id || `doc-${Date.now()}`,
      title: form.title.trim(),
      category: form.category.trim(),
      subcategory: form.subcategory.trim(),
      updatedAt: todayDate(),
    });
  };

  return (
    <Card title={doc.id ? 'Sửa tài liệu' : 'Tài liệu mới'}>
      <FormRow onSubmit={submit}>
        <Field label="Tiêu đề" className="basis-full"><Input required {...bind('title')} /></Field>
        <Field label="Danh mục"><Input list="doc-categories" {...bind('category')} /></Field>
        <Field label="Danh mục con"><Input list="doc-subcategories" {...bind('subcategory')} /></Field>
        <datalist id="doc-categories">{unique(data.documents.map((d) => d.category)).map((c) => <option key={c} value={c} />)}</datalist>
        <datalist id="doc-subcategories">
          {unique(data.documents.filter((d) => d.category === form.category).map((d) => d.subcategory)).map((c) => <option key={c} value={c} />)}
        </datalist>
        <Field label="Nội dung" className="basis-full"><Textarea rows={14} {...bind('content')} /></Field>
        <Button type="submit" variant="primary">Lưu</Button>
        <Button onClick={onCancel}>Hủy</Button>
      </FormRow>
    </Card>
  );
}
