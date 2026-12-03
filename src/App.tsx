import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import {
  createCliente,
  createOrdem,
  deleteCliente,
  deleteOrdem,
  listClientes,
  listOrdens,
  updateCliente,
  updateOrdem,
} from './database'
import type { Cliente, OrdemServico } from './database'

type Tela = 'ordens' | 'clientes'
type Status = 'Aberta' | 'Em Conserto' | 'Pronta'

function moeda(valor: number) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function App() {
  const [tela, setTela] = useState<Tela>('ordens')
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [ordens, setOrdens] = useState<OrdemServico[]>([])
  const [busca, setBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<'recente' | 'nome' | 'valor'>('recente')
  const [mensagem, setMensagem] = useState('')

  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')

  const [ordemEditando, setOrdemEditando] = useState<OrdemServico | null>(null)
  const [clienteId, setClienteId] = useState('')
  const [aparelho, setAparelho] = useState('')
  const [defeito, setDefeito] = useState('')
  const [valor, setValor] = useState('')
  const [status, setStatus] = useState<Status>('Aberta')

  async function carregar() {
    setClientes(await listClientes())
    setOrdens(await listOrdens())
  }

  useEffect(() => { void carregar() }, [])

  const ordensFiltradas = useMemo(() => {
    const texto = busca.trim().toLowerCase()
    const resultado = ordens.filter((ordem) =>
      !texto ||
      ordem.cliente_nome.toLowerCase().includes(texto) ||
      ordem.aparelho.toLowerCase().includes(texto),
    )
    return [...resultado].sort((a, b) => {
      if (ordenacao === 'nome') return a.cliente_nome.localeCompare(b.cliente_nome)
      if (ordenacao === 'valor') return b.valor - a.valor
      return b.id - a.id
    })
  }, [ordens, busca, ordenacao])

  const prontas = ordens.filter((ordem) => ordem.status === 'Pronta').length

  async function salvarCliente(evento: FormEvent) {
    evento.preventDefault()
    if (!nome.trim()) { setMensagem('Informe o nome do cliente.') ; return }
    if (!telefone.trim()) { setMensagem('Informe o telefone do cliente.') ; return }
    try {
      if (clienteEditando) await updateCliente(clienteEditando.id, nome.trim(), telefone.trim())
      else await createCliente(nome.trim(), telefone.trim())
      setNome(''); setTelefone(''); setClienteEditando(null); setMensagem('Cliente salvo com sucesso.')
      await carregar()
    } catch (erro) { setMensagem(erro instanceof Error ? erro.message : 'Erro ao salvar cliente.') }
  }

  async function removerCliente(cliente: Cliente) {
    if (!window.confirm(`Excluir ${cliente.nome}?`)) return
    try { await deleteCliente(cliente.id); await carregar(); setMensagem('Cliente excluído.') }
    catch (erro) { setMensagem(erro instanceof Error ? erro.message : 'Erro ao excluir cliente.') }
  }

  async function salvarOrdem(evento: FormEvent) {
    evento.preventDefault()
    if (!clienteId) { setMensagem('Selecione um cliente.') ; return }
    if (!aparelho.trim() || !defeito.trim()) { setMensagem('Preencha o aparelho e o defeito.') ; return }
    const valorNumero = Number(valor)
    if (!Number.isFinite(valorNumero) || valorNumero < 0) { setMensagem('O valor não pode ser negativo.') ; return }
    try {
      if (ordemEditando) await updateOrdem(ordemEditando.id, Number(clienteId), aparelho.trim(), defeito.trim(), valorNumero, status)
      else await createOrdem(Number(clienteId), aparelho.trim(), defeito.trim(), valorNumero, status)
      limparOrdem(); setMensagem('Ordem de serviço salva com sucesso.')
      await carregar()
    } catch (erro) { setMensagem(erro instanceof Error ? erro.message : 'Erro ao salvar ordem.') }
  }

  async function removerOrdem(ordem: OrdemServico) {
    if (!window.confirm(`Excluir a ordem #${ordem.id}?`)) return
    await deleteOrdem(ordem.id); await carregar(); setMensagem('Ordem excluída.')
  }

  function limparOrdem() {
    setOrdemEditando(null); setClienteId(''); setAparelho(''); setDefeito(''); setValor(''); setStatus('Aberta')
  }

  function editarOrdem(ordem: OrdemServico) {
    setOrdemEditando(ordem); setClienteId(String(ordem.cliente_id)); setAparelho(ordem.aparelho)
    setDefeito(ordem.defeito); setValor(String(ordem.valor)); setStatus(ordem.status)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">AT</span><div><strong>Assistência</strong><small>Técnica</small></div></div>
        <nav>
          <button className={tela === 'ordens' ? 'active' : ''} onClick={() => setTela('ordens')}>Ordens de serviço</button>
          <button className={tela === 'clientes' ? 'active' : ''} onClick={() => setTela('clientes')}>Clientes</button>
        </nav>
      </aside>

      <main>
        <header className="topbar"><div><small>Painel principal</small><h1>{tela === 'ordens' ? 'Ordens de serviço' : 'Clientes'}</h1></div></header>
        {mensagem && <div className="alert">{mensagem}<button onClick={() => setMensagem('')} aria-label="Fechar">×</button></div>}

        {tela === 'ordens' ? (
          <>
            <section className="stats">
              <article><span>Total de ordens</span><strong>{ordens.length}</strong></article>
              <article><span>Ordens prontas</span><strong>{prontas}</strong></article>
              <article><span>Em atendimento</span><strong>{ordens.filter(o => o.status === 'Em Conserto').length}</strong></article>
            </section>
            <section className="card form-card">
              <h2>{ordemEditando ? 'Editar ordem' : 'Nova ordem de serviço'}</h2>
              <form className="grid-form" onSubmit={salvarOrdem}>
                <label>Cliente<select value={clienteId} onChange={e => setClienteId(e.target.value)}><option value="">Selecione...</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
                <label>Aparelho<input value={aparelho} onChange={e => setAparelho(e.target.value)} placeholder="Ex.: iPhone 11" /></label>
                <label>Defeito<input value={defeito} onChange={e => setDefeito(e.target.value)} placeholder="Ex.: Não liga" /></label>
                <label>Valor (R$)<input type="number" min="0" step="0.01" value={valor} onChange={e => setValor(e.target.value)} /></label>
                <label>Status<select value={status} onChange={e => setStatus(e.target.value as Status)}><option>Aberta</option><option>Em Conserto</option><option>Pronta</option></select></label>
                <div className="form-actions"><button type="submit" className="primary">{ordemEditando ? 'Salvar alterações' : 'Abrir ordem'}</button>{ordemEditando && <button type="button" className="secondary" onClick={limparOrdem}>Cancelar</button>}</div>
              </form>
            </section>
            <section className="card">
              <div className="card-header"><h2>Registros</h2><div className="tools"><input aria-label="Buscar" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar cliente ou aparelho" /><select value={ordenacao} onChange={e => setOrdenacao(e.target.value as typeof ordenacao)}><option value="recente">Mais recentes</option><option value="nome">Nome do cliente</option><option value="valor">Maior valor</option></select></div></div>
              <div className="table-wrap"><table><thead><tr><th>ID</th><th>Cliente</th><th>Aparelho</th><th>Defeito</th><th>Valor</th><th>Status</th><th>Ações</th></tr></thead><tbody>
                {ordensFiltradas.map(ordem => <tr key={ordem.id}><td>#{ordem.id}</td><td>{ordem.cliente_nome}</td><td>{ordem.aparelho}</td><td>{ordem.defeito}</td><td>{moeda(ordem.valor)}</td><td><span className={`status ${ordem.status.toLowerCase().replace(' ', '-')}`}>{ordem.status}</span></td><td><button className="edit" onClick={() => editarOrdem(ordem)}>Editar</button><button className="delete" onClick={() => void removerOrdem(ordem)}>Excluir</button></td></tr>)}
                {!ordensFiltradas.length && <tr><td colSpan={7} className="empty">Nenhuma ordem encontrada.</td></tr>}
              </tbody></table></div>
            </section>
          </>
        ) : (
          <>
            <section className="card form-card">
              <h2>{clienteEditando ? 'Editar cliente' : 'Cadastrar cliente'}</h2>
              <form className="client-form" onSubmit={salvarCliente}><label>Nome completo<input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do cliente" /></label><label>Telefone<input value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="(62) 99999-9999" /></label><div className="form-actions"><button type="submit" className="primary">{clienteEditando ? 'Salvar alterações' : 'Cadastrar'}</button>{clienteEditando && <button type="button" className="secondary" onClick={() => { setClienteEditando(null); setNome(''); setTelefone('') }}>Cancelar</button>}</div></form>
            </section>
            <section className="card"><div className="card-header"><h2>Lista de clientes</h2></div><div className="table-wrap"><table><thead><tr><th>ID</th><th>Nome</th><th>Telefone</th><th>Ações</th></tr></thead><tbody>{clientes.map(c => <tr key={c.id}><td>#{c.id}</td><td>{c.nome}</td><td>{c.telefone}</td><td><button className="edit" onClick={() => { setClienteEditando(c); setNome(c.nome); setTelefone(c.telefone) }}>Editar</button><button className="delete" onClick={() => void removerCliente(c)}>Excluir</button></td></tr>)}{!clientes.length && <tr><td colSpan={4} className="empty">Nenhum cliente cadastrado.</td></tr>}</tbody></table></div></section>
          </>
        )}
      </main>
    </div>
  )
}

export default App
