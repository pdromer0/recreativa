import { expect, test } from "@playwright/test";
import { captura } from "./captura";

const IMAGENES = [
  "mueble.png",
  "vibora-bosque.png",
  "derrumbe-hielo.png",
  "marcianos-planeta-rojo.png",
  "desminado-jardin.png",
];

test("la web construida arranca y enseña el título", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Recreativa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Recreativa");
  await captura(page, "inicio");
});

test("abrir una ruta directamente devuelve la web, no un 404 del servidor", async ({ page }) => {
  const respuesta = await page.goto("/juego/serpiente");
  expect(respuesta?.status()).toBe(200);
  expect(respuesta?.headers()["content-type"]).toContain("text/html");
  await expect(page).toHaveTitle("Recreativa");
});

test("la web construida incluye las cinco imágenes de la web", async ({ page }) => {
  for (const imagen of IMAGENES) {
    const respuesta = await page.goto(`/imagenes/${imagen}`);
    expect(respuesta?.status(), imagen).toBe(200);
    expect(respuesta?.headers()["content-type"], imagen).toBe("image/png");
  }
});
