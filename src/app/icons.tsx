const paths = {
  logo: "M2 12 9 5l7 7-7 7-7-7Zm12-7 7 7-7 7",
  github: "M9 19c-4.3 1.3-4.3-2.2-6-2.7m12 5v-3.4a3 3 0 0 0-.9-2.3c3-.3 6.1-1.4 6.1-6.8a5.2 5.2 0 0 0-1.4-3.6c.1-.4.6-1.8-.2-3.7 0 0-1.1-.4-3.7 1.4a13 13 0 0 0-6.8 0C5.5 1.1 4.4 1.5 4.4 1.5c-.8 1.9-.3 3.3-.2 3.7a5.2 5.2 0 0 0-1.4 3.6c0 5.4 3.1 6.5 6.1 6.8a3 3 0 0 0-.9 2.3v3.4",
  eye: "M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  diagonal: "M7 17 17 7M7 7h10v10",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  screen: "M3 4h18v13H3zm9 13v4m-4 0h8",
  layers: "m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5",
  image: "M3 3h18v18H3zm0 14 5-5 4 4 4-6 5 6M8 8h.01",
  library: "M3 4h4v16H3zm7 0h4v16h-4zm6 1 4-1 3 15-4 1z",
  chevron: "m9 6 6 6-6 6",
  chat: "M20 11a7 7 0 0 1-7 7H8l-4 3v-7a7 7 0 0 1 7-10h2a7 7 0 0 1 7 7Z",
  agent: "M12 3v4m-8 7h2m12 0h2M6 8h12v12H6zM9 13h.01M15 13h.01M9 17h6",
  activity: "M3 12h4l3-6 4 12 3-6h4",
  search: "M16 16l4 4m-2-9a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5m-3 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  moon: "M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z",
  close: "m6 6 12 12M18 6 6 18",
  copy: "M9 9h11v11H9zM15 5V4H4v11h1",
  check: "m5 12 4 4L19 6",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  terminal: "m5 6 6 6-6 6m8 0h6",
  spark: "M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z",
  bookmark: "M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4z",
  sidebar: "M3 4h18v16H3zm6 0v16",
  bolt: "m13 2-8 12h6l-1 8 9-12h-6z",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z",
  book: "M12 20V5M3 4h5a4 4 0 0 1 4 3 4 4 0 0 1 4-3h5v14h-6l-3 2-3-2H3Z",
  palette: "M12 3a9 9 0 0 0 0 18h1a2 2 0 0 0 1-4c-1-.4-.9-2 1-2h2a4 4 0 0 0 4-4c0-5-4-8-9-8zm-4 6h.01M12 7h.01m4 2h.01m-10 4h.01",
  down: "m6 9 6 6 6-6",
  back: "M19 12H5m6-6-6 6 6 6",
};

export function Icon({ name, className = "size-4" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={paths[name]} />
    </svg>
  );
}
