// src/data/authUsers.js
import { createSaltedHash } from "../utils/passwordCrypto";

export async function buildInitialUsers() {
  const seedAccounts = [
    {
      name: "System Administrator",
      email: "admin@diamondwl.com",
      password: "123",
      role: "Admin",
      department: "All",
    },
    {
      name: "Kanimba Janvier",
      email: "opsmanager@diamondwl.com",
      password: "123",
      role: "Operations Manager",
      department: "Operations",
    },
    {
      name: "Opportune Irakoze",
      email: "operations@diamondwl.com",
      password: "123",
      role: "Department",
      department: "Operations",
    },
    {
      name: "Mukamurara Speciose",
      email: "finance@diamondwl.com",
      password: "123",
      role: "Department",
      department: "Finance",
    },
    {
      name: "Sales Manager",
      email: "sales@diamondwl.com",
      password: "123",
      role: "Department",
      department: "Sales",
    },
    {
      name: "Clearing Officer",
      email: "clearing@diamondwl.com",
      password: "123",
      role: "Department",
      department: "Clearing",
    },
  ];

  return Promise.all(
    seedAccounts.map(async (account, index) => {
      const { salt, passwordHash } = await createSaltedHash(account.password);
      return {
        id: index + 1,
        name: account.name,
        email: account.email,
        salt,
        passwordHash,
        role: account.role,
        department: account.department,
      };
    })
  );
}