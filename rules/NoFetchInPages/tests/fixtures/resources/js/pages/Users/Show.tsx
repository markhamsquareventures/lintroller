import axios from 'axios';

type Props = { id: number };

export default function Show({ id }: Props) {
  const load = () => fetch(`/api/users/${id}`);
  const save = () => axios.post('/api/users', { id });

  return (
    <div>
      <button onClick={load}>Load</button>
      <button onClick={save}>Save</button>
    </div>
  );
}
