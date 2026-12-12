import Button from './Button.jsx';

const PATHS = {
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  save: 'M5 13l4 4L19 7',
  delete: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  cancel: 'M6 6l12 12M18 6L6 18',
};

export default function IconButton({ icon, label, ...props }) {
  return (
    <Button size="icon" title={label} aria-label={label} {...props}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
        <path d={PATHS[icon]} />
      </svg>
    </Button>
  );
}
