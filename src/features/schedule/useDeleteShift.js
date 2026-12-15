import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { dayOf, staffNames, timeRange } from '../../lib/format.js';
import { buildMatcher } from '../../lib/names.js';
import { patternKey } from '../../lib/recurrence.js';
import { useData } from '../../state/DataContext.jsx';

/* Xóa ca ở mọi lần lặp; đang xem 1 người trên ca làm chung thì chỉ gỡ người đó. */
export function useDeleteShift(selected) {
  const { data, commit } = useData();
  return async (shift) => {
    const match = buildMatcher(data.employees);
    const me = data.employees.find((e) => e.userName === selected);
    const mine = (r) => me && match(r.userFullName).includes(me);
    const onlyMe = me && shift.eventResources.some(mine) && shift.eventResources.some((r) => !mine(r));
    if (!await confirmDialog({
      title: onlyMe ? 'Remove from shift?' : 'Delete shift?',
      message: `${onlyMe ? `Remove ${me.userName} from shift` : 'Delete shift'} ${dayOf(shift)} ${timeRange(shift)} (${staffNames(shift)})?\nThis applies to every repeat of the shift.`,
      confirmLabel: onlyMe ? 'Remove' : 'Delete',
    })) return;
    const key = shift.key || patternKey(shift);
    commit({
      shifts: data.shifts.flatMap((s) => {
        if (patternKey(s) !== key) return [s];
        return onlyMe ? [{ ...s, eventResources: s.eventResources.filter((r) => !mine(r)) }] : [];
      }),
    });
  };
}
