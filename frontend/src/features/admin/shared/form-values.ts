export const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();
export const checked = (data: FormData, name: string) => data.get(name) === 'on';
