import { Button, Tooltip } from '@fluentui/react-components';
import { ChartColumn, Table2 } from 'lucide-react';

/** Switches one chart between the chart and its figures in a table. */
export function ViewToggle({ chart, asTable, onChange }: { chart: string; asTable: boolean; onChange: (asTable: boolean) => void }) {
  return (
    <Tooltip content={asTable ? 'Show chart' : 'Show table'} relationship="description">
      <Button size="small" aria-label={`${chart}: ${asTable ? 'show chart' : 'show table'}`} icon={asTable ? <ChartColumn size={14} /> : <Table2 size={14} />} onClick={() => onChange(!asTable)} />
    </Tooltip>
  );
}
