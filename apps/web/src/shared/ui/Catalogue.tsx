import { ReactNode, useState } from 'react';
import { request } from '../api/client';
import { useQuery } from '../api/useQuery';
import { attempt, Button } from './Button';
import { Actions, Card, Status } from './Card';
import { Column, DataTable } from './DataTable';
import { Field, Form, Values } from './Form';

interface Props<T> {
  path: string;
  noun: string;
  fields: Field[];
  initial: Values;
  columns: Column<T>[];
  toForm?: (row: T) => Values;
  toBody?: (values: Values) => unknown;
  extra?: (reload: () => void) => ReactNode;
}

/** List with add, edit and delete: the shape shared by the knowledge pages. */
export function Catalogue<T extends { _id: string }>({ path, noun, fields, initial, columns, toForm, toBody, extra }: Props<T>) {
  const { data, error, reload } = useQuery<T[]>(path);
  const [editing, setEditing] = useState<T | null>(null);
  return (
    <>
      <Card title={editing ? `Edit ${noun}` : `Add ${noun}`}>
        <Form key={editing?._id ?? 'new'} clearOnSave={!editing} fields={fields} submit={editing ? 'Save changes' : 'Add'}
          initial={editing ? (toForm?.(editing) ?? editing) : initial}
          onSubmit={async (values) => {
            await request(editing ? `${path}/${editing._id}` : path, editing ? 'PUT' : 'POST', toBody?.(values) ?? values);
            setEditing(null);
            reload();
          }} />
        {editing && <Button onClick={() => setEditing(null)}>Cancel editing</Button>}
        {extra?.(reload)}
      </Card>
      <Card>
        {!data ? <Status error={error} /> : (
          <DataTable rows={data} columns={[...columns, ['', (row) => (
            <Actions>
              <Button onClick={() => setEditing(row)}>Edit</Button>
              <Button variant="danger" onClick={() => confirm(`Delete this ${noun}?`) && attempt(request(`${path}/${row._id}`, 'DELETE'), reload)}>Delete</Button>
            </Actions>
          )]]} />
        )}
      </Card>
    </>
  );
}
