import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  addToCartApi,
  fetchCategories,
  fetchProducts,
} from "../store/storeSlice";
import { decrement, increment, resetQuantity } from "../store/counterSlice";

const STATIC_PRODUCTS = [
  { id: 1, name: "Samsung Galaxy S21", category_name: "Electronics", price: 3000, stock: 15 },
  { id: 2, name: "MacBook Pro", category_name: "Electronics", price: 7900, stock: 8 },
  { id: 3, name: "Adidas Shoes", category_name: "Footwear", price: 9000, stock: 20 },
];

export default function Products() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { products, categories, totalProducts, status, token } = useSelector((s) => s.store);
  const qty = useSelector((s) => s.counter.value);

  const [useStatic, setUseStatic] = useState(false);
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [order, setOrder] = useState("asc");
  const [page, setPage] = useState(1);
  const limit = 5;
  const [message, setMessage] = useState("");

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchProducts({ q, categoryId, sortBy, order, page, limit }));
  }, [dispatch, q, categoryId, sortBy, order, page]);

  const handleAdd = useCallback(
    async (product) => {
      if (!token) {
        navigate("/login", { state: { from: "/products" } });
        return;
      }
      const res = await dispatch(addToCartApi({ productId: product.id, quantity: qty }));
      if (res.meta.requestStatus === "fulfilled") {
        setMessage(`Added ${qty} x ${product.name} to cart.`);
        dispatch(resetQuantity());
      }
    },
    [dispatch, navigate, qty, token]
  );

  const toggleSort = (field) => {
    if (sortBy === field) {
      setOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setOrder("asc");
    }
  };

  const columns = useMemo(
    () => [
      { accessorKey: "name", header: "Product" },
      { accessorKey: "category_name", header: "Category" },
      { accessorKey: "price", header: "Price" },
      { accessorKey: "stock", header: "Stock" },
      {
        id: "actions",
        header: "Action",
        cell: ({ row }) => (
          <button onClick={() => handleAdd(row.original)}>Add to Cart</button>
        ),
      },
    ],
    [handleAdd]
  );

  const data = useStatic ? STATIC_PRODUCTS : products;

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const totalPages = Math.max(1, Math.ceil(totalProducts / limit));

  return (
    <div style={{ padding: 20 }}>
      <h2>Products</h2>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
        <input
          placeholder="Search products..."
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <select
          value={categoryId}
          onChange={(e) => {
            setPage(1);
            setCategoryId(e.target.value);
          }}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <span>Qty (counterSlice):</span>
        <button onClick={() => dispatch(decrement())}>-</button>
        <strong>{qty}</strong>
        <button onClick={() => dispatch(increment())}>+</button>

        <button onClick={() => setUseStatic((prev) => !prev)}>
          {useStatic ? "Switch to API Table" : "Show Static Table"}
        </button>
      </div>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {status === "loading" && !useStatic && <p>Loading products...</p>}

      <table border="1" cellPadding="8" cellSpacing="0" style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((header) => {
                const colId = header.column.id;
                const sortable = colId === "name" || colId === "price";
                return (
                  <th
                    key={header.id}
                    onClick={() => sortable && toggleSort(colId)}
                    style={{ cursor: sortable ? "pointer" : "default" }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {sortBy === colId ? (order === "asc" ? " ▲" : " ▼") : ""}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {!useStatic && (
        <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center" }}>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}