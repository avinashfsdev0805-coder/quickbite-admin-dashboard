
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import type { MenuItem, MenuItemRequest } from '../types/menuItem';

import {
  MENU_CATEGORY,
  MENU_CATEGORY_OPTIONS,
} from '../constants/menuCategories';

import {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  uploadMenuItemImage,
  getMenuItemImageUrl
} from '../services/menuServices';

function MenuItems() {
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Tracks whether we are adding or editing
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  //Tracks id to delete items
  const [deletingItemId, setDeletingItemId] = useState<number | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");

  const [uploadingItemId, setUploadingItemId] = useState<number | null>(null)

  // Menu data state
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Search and category filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  // const [sortOrder, setSortOrder] = useState('asc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 10;

  // Fetch menu items when component loads
  useEffect(() => {
    async function fetchMenuItems() {
      try {
        setIsLoading(true);
        setError("");

        const items = await getMenuItems();
        setMenuItems(items);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch menu items",
        );
      } finally {
        setIsLoading(false);
      }
    }

    fetchMenuItems();
  }, []);

  // Get unique categories from the menu items
  const categories = [
    "All",
    ...new Set(menuItems.map((item) => item.category)),
  ];

  // Apply search and category filters
  const filteredMenuItems = menuItems.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase().trim());

    const matchesCategory =
      selectedCategory === "All" || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Sorted Menu Items as per category
  const CATEGORY_RANK: Record<string, number> = {
    [MENU_CATEGORY.IDLI_VADA]: 0,
    [MENU_CATEGORY.BENNE_DOSA]: 1,
    [MENU_CATEGORY.RAVA_DOSA]: 2,
    [MENU_CATEGORY.COMBO]: 3,
  };

  const sortedMenuItems = [...filteredMenuItems].sort((a, b) => {
    const categoryA =
      CATEGORY_RANK[a.category.trim()] ?? MENU_CATEGORY_OPTIONS.length;

    const categoryB =
      CATEGORY_RANK[b.category.trim()] ?? MENU_CATEGORY_OPTIONS.length;

    return categoryA - categoryB;
  });

  // Calculate total number of pages
  const totalPages = Math.ceil(sortedMenuItems.length / ITEMS_PER_PAGE);
  const safeCurrentPage =
    totalPages === 0 ? 1 : Math.min(currentPage, totalPages);

  // Calculate starting and ending indexes
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;

  // Get menu items for the current page
  const paginatedMenuItems = sortedMenuItems.slice(startIndex, endIndex);

  // Reset form fields
  function resetForm() {
    setName("");
    setPrice("");
    setCategory("");
    setEditingItem(null);
    setError("");
  }

  // Open form for editing an existing item
  function handleEdit(item: MenuItem) {
    setEditingItem(item);

    setName(item.name);
    setPrice(String(item.price));
    setCategory(item.category);

    setError("");
    setIsFormOpen(true);
  }

  // Delete an item
  async function handleDelete(item: MenuItem) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${item.name}?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingItemId(item.id);
      setError("");

      // Delete from backend and database
      await deleteMenuItem(item.id);

      // Remove from React table after successful deletion
      setMenuItems((previousItems) =>
        previousItems.filter((menuItem) => menuItem.id !== item.id),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete menu item",
      );
    } finally {
      setDeletingItemId(null);
    }
  }

  async function handleImageUpload(
    item: MenuItem,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPEG, PNG, or WebP image.");
      input.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      input.value = "";
      return;
    }

    try {
      setUploadingItemId(item.id);
      setError("");

      const updatedItem = await uploadMenuItemImage(item.id, file);

      setMenuItems((previousItems) =>
        previousItems.map((menuItem) =>
          menuItem.id === item.id ? updatedItem : menuItem,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploadingItemId(null);
      input.value = "";
    }
  }


  async function handleAvailabilityToggle(item: MenuItem) {
    const updatedMenuItem: MenuItemRequest = {
      name: item.name,
      price: item.price,
      category: item.category,
      available: !item.available,
    };

    try {
      setError("");

      const updatedItem = await updateMenuItem(item.id, updatedMenuItem);

      setMenuItems((previousItems) =>
        previousItems.map((menuItem) =>
          menuItem.id === item.id ? updatedItem : menuItem,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update availability",
      );
    }
  }

  // Add new item OR update existing item
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const menuItem: MenuItemRequest = {
      name: name.trim(),
      price: Number(price),
      category,
      available: editingItem ? editingItem.available : true,
    };

    if (
      !menuItem.name ||
      !Number.isFinite(menuItem.price) ||
      menuItem.price <= 0
    ) {
      setError("Please enter a valid name and price.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      if (editingItem) {
        // UPDATE existing menu item
        const updatedItem = await updateMenuItem(editingItem.id, menuItem);

        setMenuItems((previousItems) =>
          previousItems.map((item) =>
            item.id === editingItem.id ? updatedItem : item,
          ),
        );
      } else {
        // CREATE new menu item
        const createdItem = await createMenuItem(menuItem);

        setMenuItems((previousItems) => [...previousItems, createdItem]);
      }

      resetForm();
      setIsFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save menu item");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleCancel() {
    resetForm();
    setIsFormOpen(false);
  }

  return (
    <section className="menu-page">
      <div className="menu-page-header">
        <div>
          <h1>Menu Items</h1>
          <p>Manage your restaurant's food and beverages.</p>
        </div>

        <button
          className="add-menu-button"
          onClick={() => {
            resetForm();
            setIsFormOpen(true);
          }}
        >
          + Add Menu Item
        </button>
      </div>

      {isFormOpen && (
        <div className="menu-form-container">
          <h2>{editingItem ? "Edit Menu Item" : "Add Menu Item"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="itemName">Item Name</label>
              <input
                id="itemName"
                type="text"
                placeholder="e.g. Benne Masala Dosa"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="itemPrice">Price (₹)</label>
              <input
                id="itemPrice"
                type="number"
                placeholder="e.g. 90"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="itemCategory">Food Category</label>
              <select
                id="itemCategory"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                required
              >
                <option value="">Select category</option>
                <option value={MENU_CATEGORY.IDLI_VADA}>IDLI & VADA</option>

                <option value={MENU_CATEGORY.BENNE_DOSA}>BENNE DOSA</option>

                <option value={MENU_CATEGORY.RAVA_DOSA}>RAVA DOSA</option>

                <option value={MENU_CATEGORY.COMBO}>COMBO</option>
              </select>
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
              >
                Cancel
              </button>

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? "Saving..."
                  : editingItem
                    ? "Update Menu Item"
                    : "Save Menu Item"}
              </button>
            </div>
          </form>
        </div>
      )}

      {error && <p className="error-message">{error}</p>}

      <div className="menu-filters">
        {/* Search by menu item name */}
        <input
          type="text"
          placeholder="Search menu items..."
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
        />

        {/* Filter by category */}
        <select
          value={selectedCategory}
          onChange={(event) => {
            setSelectedCategory(event.target.value);
            setCurrentPage(1);
          }}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "All Categories" : category}
            </option>
          ))}
        </select>

        {/* <select
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
        >
          <option value="asc">Name: A–Z</option>
          <option value="desc">Name: Z–A</option>
        </select> */}
      </div>

      <div className="menu-table-container">
        <table className="menu-table">
          <thead>
            <tr>
              <th>Item Name</th>
              <th>Image</th>
              <th>Category</th>
              <th>Price</th>
              <th>Availability</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6}>Loading menu items...</td>
              </tr>
            ) : menuItems.length === 0 ? (
              <tr>
                <td colSpan={6}>No menu items found.</td>
              </tr>
            ) : filteredMenuItems.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  No menu items match your search or category.
                </td>
              </tr>
            ) : (
              paginatedMenuItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>
                    {item.imageUrl ? (
                      <img
                        src={getMenuItemImageUrl(item.imageUrl)}
                        alt={item.name}
                        className="menu-item-thumbnail"
                      />
                    ) : (
                      <span>No image</span>
                    )}
                  </td>
                  <td>{item.category}</td>
                  <td>₹{item.price}</td>
                  <td>
                    <div className="availability-control">
                      <span
                        className={`availability-label ${
                          item.available ? "is-available" : "is-unavailable"
                        }`}
                      >
                        {item.available ? "Available" : "Unavailable"}
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.available}
                        aria-label={`Toggle availability for ${item.name}`}
                        className={`availability-toggle ${
                          item.available ? "active" : ""
                        }`}
                        onClick={() => handleAvailabilityToggle(item)}
                        disabled={isSubmitting || deletingItemId !== null}
                      >
                        <span className="toggle-slider" />
                      </button>
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      disabled={isSubmitting}
                    >
                      Edit
                    </button>
                    {" | "}
                    <label
                      htmlFor={`menu-image-${item.id}`}
                      className="upload-image-button"
                    >
                      {uploadingItemId === item.id
                        ? "Uploading..."
                        : item.imageUrl
                          ? "Replace Image"
                          : "Upload Image"}
                    </label>

                    <input
                      id={`menu-image-${item.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: "none" }}
                      disabled={uploadingItemId !== null}
                      onChange={(event) => handleImageUpload(item, event)}
                    />
                    {" | "}
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={deletingItemId !== null}
                    >
                      {deletingItemId === item.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Pagination */}
      <div className="pagination-container">
        <span className="pagination-info">
          Showing {sortedMenuItems.length === 0 ? 0 : startIndex + 1}
          {" - "}
          {Math.min(endIndex, sortedMenuItems.length)}
          {" of "}
          {sortedMenuItems.length} items
        </span>

        <div className="pagination-controls">
          <button
            type="button"
            onClick={() => setCurrentPage((previous) => previous - 1)}
            disabled={safeCurrentPage === 1}
          >
            Previous
          </button>

          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (page) => (
              <button
                type="button"
                key={page}
                className={safeCurrentPage === page ? "active-page" : ""}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => setCurrentPage((previous) => previous + 1)}
            disabled={safeCurrentPage === totalPages || totalPages === 0}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

export default MenuItems;
