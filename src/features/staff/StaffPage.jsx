import { useCan } from '../../auth/SessionContext.jsx';
import { useMessage } from '../../components/ui/Message.jsx';
import AddStaffForm from './AddStaffForm.jsx';
import StaffTable from './StaffTable.jsx';

export default function StaffPage() {
  const status = useMessage();
  const { edit } = useCan('staff');
  return (
    <>
      {edit && <AddStaffForm status={status} />}
      <StaffTable status={status} />
    </>
  );
}
