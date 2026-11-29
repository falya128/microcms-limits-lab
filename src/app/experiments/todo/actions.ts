"use server";

import { revalidatePath } from "next/cache";
import { addEntry, deleteEntry, isKind, updateEntry } from "@/lib/entries";

const PATH = "/experiments/todo";

export async function addTodo(formData: FormData): Promise<void> {
  const title = String(formData.get("title") ?? "").trim().slice(0, 100);
  if (!title) return;
  await addEntry({ kind: "todo", title, done: false });
  revalidatePath(PATH);
}

export async function toggleTodo(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const done = formData.get("done") === "true";
  // entries は家計簿・ランキングと共用なので、ToDo のデータだけを書き換える
  if (!(await isKind(id, "todo"))) return;
  await updateEntry(id, { done: !done });
  revalidatePath(PATH);
}

export async function removeTodo(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  if (!(await isKind(id, "todo"))) return;
  await deleteEntry(id);
  revalidatePath(PATH);
}
