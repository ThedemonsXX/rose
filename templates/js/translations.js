export async function loadTranslations(url = "./translations.json") {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load translations: ${response.status}`);
  const data = await response.json();
  return Array.isArray(data) ? data : data.translations || [];
}
