export function runtimeKey(node = process.versions.node) {
  return `${process.platform}-${process.arch}-node${node.split(".")[0]}`
}

if (import.meta.main) console.log(runtimeKey())
