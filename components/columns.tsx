"use client"

import { createColumnHelper } from "@tanstack/react-table"
import type { ColumnDef } from "@tanstack/react-table"

import { COLS } from "@/lib/constants"
import type { PacmanTableFeatures } from "@/lib/data-table-features"
import type { PacmanStore } from "@/lib/pacman-store"
import type { MazeRow } from "@/lib/types"

import { PacmanCell } from "./maze-cell"

const columnHelper = createColumnHelper<PacmanTableFeatures, MazeRow>()

export function createPacmanColumns(
  store: PacmanStore
): Array<ColumnDef<PacmanTableFeatures, MazeRow>> {
  return Array.from({ length: COLS }, (_, colIndex) =>
    columnHelper.display({
      id: `c_${colIndex}`,
      cell: ({ row }) => <PacmanCell store={store} r={row.original.rowIndex} c={colIndex} />,
    })
  )
}
