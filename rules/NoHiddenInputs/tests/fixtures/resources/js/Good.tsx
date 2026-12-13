export function Good(props: Record<string, unknown>) {
  return (
    <form>
      <input type="text" name="title" />
      <input {...props} />
    </form>
  );
}
