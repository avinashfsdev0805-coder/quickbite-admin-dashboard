
import type { MenuItem, MenuItemRequest } from '../types/menuItem'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'

const MENU_ITEMS_URL = `${API_BASE_URL}/menu-items`

async function checkResponse(response: Response): Promise<void> {
  if (!response.ok) {
    const message = await response.text()
    throw new Error(
      message || `Request failed with status ${response.status}`
    )
  }
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const response = await fetch(MENU_ITEMS_URL)

  await checkResponse(response)

  return response.json()
}

export async function createMenuItem(
  menuItem: MenuItemRequest
): Promise<MenuItem> {
  const response = await fetch(MENU_ITEMS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(menuItem),
  })

  await checkResponse(response)

  return response.json()
}

export async function updateMenuItem(
  id: number,
  menuItem: MenuItemRequest
): Promise<MenuItem> {
  const response = await fetch(`${MENU_ITEMS_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(menuItem),
  })

  await checkResponse(response)

  return response.json()
}

export async function deleteMenuItem(id: number): Promise<void> {
  const response = await fetch(`${MENU_ITEMS_URL}/${id}`, {
    method: 'DELETE',
  })

  await checkResponse(response)
}


export async function uploadMenuItemImage(
  id: number,
  image: File
): Promise<MenuItem> {
  const formData = new FormData()

  formData.append('image', image)

  const response = await fetch(`${MENU_ITEMS_URL}/${id}/image`, {
    method: 'POST',
    body: formData,
  })

  await checkResponse(response)

  return response.json()
}

// Convert the backend's relative image URL into a browser-accessible URL
const API_ORIGIN = new URL(API_BASE_URL).origin

export function getMenuItemImageUrl(imageUrl: string): string {
  return new URL(imageUrl, API_ORIGIN).toString()
}

