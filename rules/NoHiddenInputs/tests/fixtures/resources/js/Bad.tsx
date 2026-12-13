export function Bad({ id }: { id: number }) {
  return (
    <form>
      <input type="hidden" name="id" value={id} />
      <input type={'hidden'} name="token" />
    </form>
  );
}
