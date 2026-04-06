import type { Database as GeneratedDatabase, Json as GeneratedJson } from "./generated/supabase.types";

export type Database = GeneratedDatabase;
export type Json = GeneratedJson;

type PublicSchema = Database["public"];

export type TableName = keyof PublicSchema["Tables"];
export type TableRow<Name extends TableName> = PublicSchema["Tables"][Name]["Row"];
export type TableInsert<Name extends TableName> = PublicSchema["Tables"][Name]["Insert"];
export type TableUpdate<Name extends TableName> = PublicSchema["Tables"][Name]["Update"];
