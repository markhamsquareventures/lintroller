export default function Table() {
  const refresh = async () => {
    const http = await import('axios');
    await window.fetch('/api/users');
    return http;
  };

  return <button onClick={refresh}>Refresh</button>;
}
