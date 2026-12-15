import { isAdminUser, useSession } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import { cn } from '../../lib/cn.js';
import { useData } from '../../state/DataContext.jsx';

// Nút đánh dấu overtime ở trang Staff detail, chỉ admin / superadmin thấy
export default function FlagButton({ staff }) {
  const admin = isAdminUser(useSession().role);
  const { overtime, updateOvertime } = useData();
  if (!admin || !overtime) return null;
  const flagged = overtime.flags.some((f) => f.staff === staff);
  const toggle = () => updateOvertime({ method: 'PUT', body: { staff, flagged: !flagged } }).catch((e) => window.alert(e.message));
  return (
    <Button size="sm" aria-pressed={flagged} className={cn(flagged && 'border-warn text-warn')} onClick={toggle}>
      {flagged ? '⚑ Overtime flagged' : '⚐ Flag overtime'}
    </Button>
  );
}
