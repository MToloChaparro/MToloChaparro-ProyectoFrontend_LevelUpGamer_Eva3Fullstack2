import { fireEvent } from '@testing-library/react';

export const pickFiles = (el, files) => {
  if (!el) throw new Error('Input file no encontrado');
  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  el.files = dt.files;
  fireEvent.change(el, { target: { files: dt.files }, currentTarget: { files: dt.files } });
};