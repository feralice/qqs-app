import { onlyDigits } from "../../shared/format/masks";

export type AddressParts = {
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  uf: string;
};

export const emptyAddress: AddressParts = { cep: "", street: "", number: "", complement: "", district: "", city: "", uf: "" };

// O backend guarda o endereço como um texto só; montamos na ordem usual dos Correios.
export function composeAddress(parts: AddressParts): string {
  const city = parts.city.trim();
  const uf = parts.uf.trim().toUpperCase();
  const place = city && uf ? `${city} - ${uf}` : city || uf;
  return [parts.street, parts.number, parts.complement, parts.district, place, parts.cep]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

type ViaCepAnswer = { erro?: boolean | string; logradouro?: string; bairro?: string; localidade?: string; uf?: string };

export async function lookupCep(
  cep: string,
  fetcher: typeof fetch = fetch,
): Promise<Pick<AddressParts, "street" | "district" | "city" | "uf"> | undefined> {
  const digits = onlyDigits(cep);
  if (digits.length !== 8) return undefined;
  try {
    const response = await fetcher(`https://viacep.com.br/ws/${digits}/json/`);
    if (!response.ok) return undefined;
    const data = (await response.json()) as ViaCepAnswer;
    if (data.erro || !data.localidade) return undefined;
    return { street: data.logradouro ?? "", district: data.bairro ?? "", city: data.localidade, uf: data.uf ?? "" };
  } catch {
    return undefined;
  }
}
