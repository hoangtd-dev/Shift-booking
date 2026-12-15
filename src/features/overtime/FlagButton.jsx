import { useEffect, useState } from 'react';
import { isAdminUser, useSession } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import { api } from '../../lib/api.js';
import { cn } from '../../lib/cn.js';

// Nút đánh dấu overtime ở trang Staff detail, chỉ admin / superadmin thấy
export default function FlagButton({ staff }) {
  const admin = isAdminUser(useSession().role);
  const [flagged, setFlagged] = useState(null); // null = đang tải
  const has = (res) => res.flags.some((f) => f.staff === staff);
  useEffect(() => {
    if (admin) api('/api/overtime').then((res) => setFlagged(has(res))).catch(() => setFlagged(null));
  }, [admin, staff]);
  if (!admin || flagged === null) return null;
  const toggle = () => api('/api/overtime', { method: 'PUT', body: { staff, flagged: !flagged } })
    .then((res) => setFlagged(has(res))).catch((e) => window.alert(e.message));
  return (
    <Button size="sm" aria-pressed={flagged} className={cn(flagged && 'border-warn text-warn')} onClick={toggle}>
      {flagged ? '⚑ Overtime flagged' : '⚐ Flag overtime'}
    </Button>
  );
}
