const PATHS: Record<string, string> = {
  home: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',
  food: 'M7 3v7a2 2 0 002 2v9M5 3v6M11 3v6a2 2 0 01-2 2M17 21V3c-2.500 1.500-3.500 4-3.500 8h3.500',
  bolt: 'M13 2L5 14h6l-1 8 9-12h-6z',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  barcode: 'M4 6v12M8 6v12M11 6v12M15 6v12M17.500 6v12M20 6v12',
  workout: 'M3 10v4M6 7v10M6 12h12M18 7v10M21 10v4',
  progress: 'M4 20V4M4 20h16M8 15l4-5 3 3 5-6',
  body: 'M12 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM5 9l7 1 7-1M12 10v6M12 16l-3 6M12 16l3 6',
  partner: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2.500.800 4 2.600 4 5.500',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 13l4 4L19 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  play: 'M8 5l11 7-11 7z',
  tips: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.600.500 1 1.200 1 2.100h5c0-.900.400-1.600 1-2.100A6 6 0 0012 3z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  history: 'M3 12a9 9 0 109-9 9 9 0 00-7.500 4M3 3v4h4M12 7v5l3 2',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19',
  moon: 'M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z',
  trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  trophy: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 21h8M10 17h4v4',
  timer: 'M12 22a8 8 0 100-16 8 8 0 000 16zM12 10v4M9 2h6',
  flip: 'M3 8h3.500L8.500 5h7l2 3H21v11H3zM8.800 13a3.300 3.300 0 015.900-2M15.200 13a3.300 3.300 0 01-5.900 2M14.700 8.700V11h-2.300M9.300 17.300V15h2.300',
}

export default function Icon({ name, size = 22 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.5 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
