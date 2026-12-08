import { useMessage } from '../../components/ui/Message.jsx';
import AddStaffForm from './AddStaffForm.jsx';
import StaffTable from './StaffTable.jsx';

export default function StaffPage() {
  const status = useMessage();
  return (
    <>
      <AddStaffForm status={status} />
      <StaffTable status={status} />
    </>
  );
}
