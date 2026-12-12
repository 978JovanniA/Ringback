import { prisma } from "./db";
import { isValidPhone, normalizePhone, phoneKey } from "./phones";

export async function findClientByPhone(businessId: string, rawPhone: string) {
  const key = phoneKey(rawPhone);
  if (key.length !== 10) return null;
  return prisma.client.findUnique({
    where: { businessId_phoneKey: { businessId, phoneKey: key } },
  });
}

export async function createClient(
  businessId: string,
  input: { name: string; phone: string; address?: string; notes?: string },
) {
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Enter the customer's name.");
  if (!isValidPhone(input.phone)) throw new Error("Enter a phone number with an area code.");
  const phone = normalizePhone(input.phone);
  try {
    return await prisma.client.create({
      data: {
        businessId,
        name,
        phone,
        phoneKey: phoneKey(phone),
        address: input.address?.trim().slice(0, 200) ?? "",
        notes: input.notes?.trim().slice(0, 2000) ?? "",
      },
    });
  } catch (error) {
    if (isUnique(error)) throw new Error("You already have a client with that number.");
    throw error;
  }
}

export async function updateClient(
  businessId: string,
  id: string,
  input: { name: string; address: string; notes: string },
) {
  const client = await prisma.client.findFirst({ where: { id, businessId } });
  if (!client) return null;
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Enter the customer's name.");
  return prisma.client.update({
    where: { id: client.id },
    data: {
      name,
      address: input.address.trim().slice(0, 200),
      notes: input.notes.trim().slice(0, 2000),
    },
  });
}

export async function listClients(businessId: string, query: string) {
  const rows = await prisma.client.findMany({
    where: { businessId },
    include: { callbacks: { orderBy: { calledAt: "desc" }, take: 1 } },
    orderBy: { name: "asc" },
  });
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  const digits = q.replace(/\D/g, "");
  return rows.filter((client) => {
    const haystack = `${client.name} ${client.address} ${client.notes}`.toLowerCase();
    if (haystack.includes(q)) return true;
    return Boolean(digits) && client.phoneKey.includes(digits);
  });
}

export async function getClient(businessId: string, id: string) {
  return prisma.client.findFirst({
    where: { id, businessId },
    include: {
      callbacks: { orderBy: { calledAt: "desc" } },
      appointments: { orderBy: { startsAt: "desc" }, take: 8 },
    },
  });
}

function isUnique(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
}
