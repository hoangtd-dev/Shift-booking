// editable: tính năng có thao tác thêm / sửa / xóa; còn lại chỉ có quyền xem
export const FEATURES = {
  search: { editable: false },
  schedule: { editable: true },
  staff: { editable: true },
  swap: { editable: false },
  leave: { editable: true },
  regions: { editable: false },
  award: { editable: false },
  documents: { editable: true },
  data: { editable: true },
};

const build = (rule) => Object.fromEntries(Object.entries(FEATURES).map(([id, f]) => {
  const { view, edit } = rule(id);
  const canEdit = f.editable && edit === true;
  return [id, { view: view === true || canEdit, edit: canEdit }];
}));

export const fullAccess = () => build(() => ({ view: true, edit: true }));
// Mặc định staff chỉ xem, không vào trang Dữ liệu
export const defaultStaff = () => build((id) => ({ view: id !== 'data' }));
// Bỏ mọi khóa lạ, quyền sửa kéo theo quyền xem
export const sanitize = (input) => build((id) => input?.[id] || {});
