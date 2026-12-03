export type Cliente = { id: number; nome: string; telefone: string }
export type Status = 'Aberta' | 'Em Conserto' | 'Pronta'
export type OrdemServico = {
  id: number
  cliente_id: number
  cliente_nome: string
  aparelho: string
  defeito: string
  valor: number
  status: Status
}

const DB_NAME = 'assistencia_tecnica_db'
const DB_VERSION = 1

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('clientes')) {
        const clientes = db.createObjectStore('clientes', { keyPath: 'id', autoIncrement: true })
        clientes.add({ nome: 'João Silva', telefone: '(62) 99911-2233' })
        clientes.add({ nome: 'Maria Souza', telefone: '(62) 98822-3344' })
        clientes.add({ nome: 'Carlos Lima', telefone: '(62) 99233-4455' })
      }
      if (!db.objectStoreNames.contains('ordens_servico')) {
        const ordens = db.createObjectStore('ordens_servico', { keyPath: 'id', autoIncrement: true })
        ordens.createIndex('cliente_id', 'cliente_id')
        ordens.add({ cliente_id: 1, aparelho: 'iPhone 11', defeito: 'Não liga', valor: 280, status: 'Em Conserto' })
        ordens.add({ cliente_id: 2, aparelho: 'Samsung A54', defeito: 'Tela quebrada', valor: 450, status: 'Pronta' })
        ordens.add({ cliente_id: 3, aparelho: 'Motorola G84', defeito: 'Não carrega', valor: 190, status: 'Aberta' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(storeName: 'clientes' | 'ordens_servico', mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode)
    const request = action(transaction.objectStore(storeName))
    request.onsuccess = () => resolve(request.result as T)
    request.onerror = () => reject(request.error)
    transaction.oncomplete = () => db.close()
  })
}

export async function listClientes(): Promise<Cliente[]> {
  return run<Cliente[]>('clientes', 'readonly', store => store.getAll())
}

export async function createCliente(nome: string, telefone: string): Promise<number> {
  return run<number>('clientes', 'readwrite', store => store.add({ nome, telefone }))
}

export async function updateCliente(id: number, nome: string, telefone: string): Promise<void> {
  await run<IDBValidKey>('clientes', 'readwrite', store => store.put({ id, nome, telefone }))
}

export async function deleteCliente(id: number): Promise<void> {
  const ordens = await listOrdensRaw()
  if (ordens.some(ordem => ordem.cliente_id === id)) {
    throw new Error('Não é possível excluir um cliente com ordens cadastradas.')
  }
  await run<void>('clientes', 'readwrite', store => store.delete(id))
}

async function listOrdensRaw(): Promise<Array<Omit<OrdemServico, 'cliente_nome'>>> {
  return run<Array<Omit<OrdemServico, 'cliente_nome'>>>('ordens_servico', 'readonly', store => store.getAll())
}

export async function listOrdens(): Promise<OrdemServico[]> {
  const [clientes, ordens] = await Promise.all([listClientes(), listOrdensRaw()])
  const nomes = new Map(clientes.map(cliente => [cliente.id, cliente.nome]))
  return ordens.map(ordem => ({ ...ordem, cliente_nome: nomes.get(ordem.cliente_id) ?? 'Cliente removido' }))
}

export async function createOrdem(cliente_id: number, aparelho: string, defeito: string, valor: number, status: Status): Promise<number> {
  return run<number>('ordens_servico', 'readwrite', store => store.add({ cliente_id, aparelho, defeito, valor, status }))
}

export async function updateOrdem(id: number, cliente_id: number, aparelho: string, defeito: string, valor: number, status: Status): Promise<void> {
  await run<IDBValidKey>('ordens_servico', 'readwrite', store => store.put({ id, cliente_id, aparelho, defeito, valor, status }))
}

export async function deleteOrdem(id: number): Promise<void> {
  await run<void>('ordens_servico', 'readwrite', store => store.delete(id))
}
