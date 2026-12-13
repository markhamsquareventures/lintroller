export function Good(props: Record<string, unknown>) {
  return (
    <div>
      <img src="/a.png" alt="" width={40} height={40} />
      <img src="/b.png" alt="" {...props} />
    </div>
  );
}
