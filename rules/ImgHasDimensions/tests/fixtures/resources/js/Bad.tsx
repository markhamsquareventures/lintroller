export function Bad({ url }: { url: string }) {
  return (
    <div>
      <img src={url} alt="" />
      <img src={url} alt="" width={40} />
    </div>
  );
}
