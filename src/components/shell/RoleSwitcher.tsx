import { Button, Menu, MenuItemRadio, MenuList, MenuPopover, MenuTrigger, makeStyles } from '@fluentui/react-components';
import { ChevronDown } from 'lucide-react';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import type { RoleKey } from '../../types/pnl';

const useStyles = makeStyles({
  btn: {
    color: '#fff', height: '36px', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap', backgroundColor: 'rgba(255,255,255,0.09)',
    ':hover': { color: '#fff', backgroundColor: 'rgba(255,255,255,0.16)' }, ':hover:active': { color: '#fff', backgroundColor: 'rgba(255,255,255,0.2)' },
  },
  hint: { fontWeight: 400, opacity: 0.8, marginRight: '6px' },
});

/** Prototype only: act as each user to see their view. */
export function RoleSwitcher({ role, onChange }: { role: RoleKey; onChange: (r: RoleKey) => void }) {
  const s = useStyles();
  return (
    <Menu positioning="below-end" checkedValues={{ role: [role] }} onCheckedValueChange={(_, d) => onChange(d.checkedItems[0] as RoleKey)}>
      <MenuTrigger disableButtonEnhancement>
        <Button appearance="transparent" className={s.btn} icon={<ChevronDown />} iconPosition="after"><span className={s.hint}>Signed in as</span>{ROLE_NAMES[role]}</Button>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>{(Object.keys(ROLE_NAMES) as RoleKey[]).map((r) => <MenuItemRadio key={r} name="role" value={r}>{ROLE_NAMES[r]}</MenuItemRadio>)}</MenuList>
      </MenuPopover>
    </Menu>
  );
}
