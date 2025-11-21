import React, { useState, useEffect } from 'react';
import { ShoppingCart, FileText, LogOut, User, DollarSign } from 'lucide-react';
import './styles.css';

// ==================== HOOKS PERSONALIZADOS ====================

// Hook 1: useAuth - Manejo de autenticación
const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (dni, contrasena) => {
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dni, contrasena })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
    
    const data = await response.json();
    setUser(data.usuario);
    localStorage.setItem('user', JSON.stringify(data.usuario));
    return data;
  };

  const register = async (userData) => {
    const response = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
    
    return await response.json();
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return { user, login, register, logout, loading };
};

// Hook 2: useProducts - Manejo de productos
const useProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:3000/products');
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error('Error cargando productos:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStock = async (id, cantidad) => {
    const response = await fetch(`http://localhost:3000/api/products/${id}/stock`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cantidad })
    });
    return response.json();
  };

  return { products, loading, fetchProducts, updateStock };
};

// Hook 3: useApiData - Consultas externas
const useApiData = () => {
  const [tipoCambio, setTipoCambio] = useState(null);

  const consultarDNI = async (dni) => {
    const response = await fetch(`http://localhost:3000/api/reniec/${dni}`);
    if (!response.ok) throw new Error('Error consultando DNI');
    return response.json();
  };

  const consultarRUC = async (ruc) => {
    const response = await fetch(`http://localhost:3000/api/sunat/${ruc}`);
    if (!response.ok) throw new Error('Error consultando RUC');
    return response.json();
  };

  const obtenerTipoCambio = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/tipo-cambio');
      const data = await response.json();
      setTipoCambio(data);
      return data;
    } catch (error) {
      console.error('Error obteniendo tipo de cambio:', error);
    }
  };

  return { consultarDNI, consultarRUC, obtenerTipoCambio, tipoCambio };
};

// ==================== COMPONENTES ====================

// Header Component
const Header = ({ user, onLogout }) => {
  return (
    <header className="header">
      <div className="header-container">
        <div className="header-brand">
          <FileText size={28} />
          <h1>FacturaFácil</h1>
        </div>
        {user && (
          <div className="header-user">
            <div className="user-info">
              <User size={20} />
              <span>{user.nombre} {user.apellido}</span>
            </div>
            <button onClick={onLogout} className="btn btn-logout">
              <LogOut size={18} />
              Salir
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

// Product Card Component
const ProductCard = ({ product, onAdd, cantidad = 0 }) => {
  return (
    <div className="product-card">
      <h3>{product.nombre}</h3>
      <p className="product-description">{product.descripcion}</p>
      <p className="product-price">S/ {product.precio?.toFixed(2)}</p>
      <p className="product-stock">Stock: {product.stock}</p>
      <div className="product-controls">
        <button
          onClick={() => onAdd(product, -1)}
          disabled={cantidad === 0}
          className="btn btn-small btn-danger"
        >
          -
        </button>
        <span className="quantity">{cantidad}</span>
        <button
          onClick={() => onAdd(product, 1)}
          disabled={cantidad >= product.stock}
          className="btn btn-small btn-success"
        >
          +
        </button>
      </div>
    </div>
  );
};

// ==================== PÁGINAS ====================

// Home Page
const HomePage = ({ onNavigate }) => {
  return (
    <div className="page home-page">
      <div className="home-container">
        <FileText size={80} className="home-icon" />
        <h1 className="home-title">FacturaFácil</h1>
        <p className="home-subtitle">
          Sistema de facturación electrónica simple y eficiente
        </p>
        <div className="home-buttons">
          <button onClick={() => onNavigate('login')} className="btn btn-primary btn-large">
            Iniciar Sesión
          </button>
          <button onClick={() => onNavigate('register')} className="btn btn-success btn-large">
            Registrarse
          </button>
        </div>
        <div className="home-features">
          <div className="feature-card">
            <ShoppingCart size={48} className="feature-icon" />
            <h3>Facturación Rápida</h3>
            <p>Genera boletas y facturas en segundos</p>
          </div>
          <div className="feature-card">
            <DollarSign size={48} className="feature-icon" />
            <h3>Tipo de Cambio</h3>
            <p>Conversión automática PEN/USD</p>
          </div>
          <div className="feature-card">
            <FileText size={48} className="feature-icon" />
            <h3>PDF Automático</h3>
            <p>Descarga tus comprobantes al instante</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Login Page
const LoginPage = ({ onNavigate, onLogin }) => {
  const [dni, setDni] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      await onLogin(dni, contrasena);
      onNavigate('dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page auth-page">
      <div className="auth-container">
        <h2>Iniciar Sesión</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label>DNI</label>
          <input
            type="text"
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            maxLength="8"
            className="input"
          />
        </div>
        <div className="form-group">
          <label>Contraseña</label>
          <input
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
            className="input"
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="btn btn-primary btn-block"
        >
          {loading ? 'Cargando...' : 'Ingresar'}
        </button>
        <p className="auth-link">
          ¿No tienes cuenta?{' '}
          <button onClick={() => onNavigate('register')} className="link">
            Regístrate
          </button>
        </p>
      </div>
    </div>
  );
};

// Register Page
const RegisterPage = ({ onNavigate, onRegister }) => {
  const [dni, setDni] = useState('');
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [consultando, setConsultando] = useState(false);

  const { consultarDNI } = useApiData();

  const handleDNIBlur = async () => {
    if (dni.length === 8) {
      setConsultando(true);
      try {
        const data = await consultarDNI(dni);
        setNombre(data.nombres);
        setApellido(`${data.apellidoPaterno} ${data.apellidoMaterno}`);
      } catch (err) {
        setError('No se pudo consultar el DNI');
      } finally {
        setConsultando(false);
      }
    }
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      await onRegister({ dni, nombre, apellido, correo, contrasena });
      alert('Registro exitoso. Por favor inicia sesión.');
      onNavigate('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page auth-page">
      <div className="auth-container">
        <h2>Registro</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label>DNI</label>
          <input
            type="text"
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            onBlur={handleDNIBlur}
            maxLength="8"
            className="input"
          />
          {consultando && <p className="help-text">Consultando RENIEC...</p>}
        </div>
        <div className="form-group">
          <label>Nombres</label>
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="input"
          />
        </div>
        <div className="form-group">
          <label>Apellidos</label>
          <input
            type="text"
            value={apellido}
            onChange={(e) => setApellido(e.target.value)}
            className="input"
          />
        </div>
        <div className="form-group">
          <label>Correo</label>
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="input"
          />
        </div>
        <div className="form-group">
          <label>Contraseña</label>
          <input
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
            className="input"
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="btn btn-success btn-block"
        >
          {loading ? 'Registrando...' : 'Registrarse'}
        </button>
        <p className="auth-link">
          ¿Ya tienes cuenta?{' '}
          <button onClick={() => onNavigate('login')} className="link">
            Inicia sesión
          </button>
        </p>
      </div>
    </div>
  );
};

// Dashboard Page
const DashboardPage = () => {
  const { products, loading: loadingProducts, fetchProducts, updateStock } = useProducts();
  const { consultarDNI, consultarRUC, obtenerTipoCambio, tipoCambio } = useApiData();
  
  const [cart, setCart] = useState({});
  const [tipoComprobante, setTipoComprobante] = useState('boleta');
  const [documento, setDocumento] = useState('');
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteDireccion, setClienteDireccion] = useState('');
  const [consultandoDoc, setConsultandoDoc] = useState(false);
  const [generando, setGenerando] = useState(false);

  useEffect(() => {
    fetchProducts();
    obtenerTipoCambio();
  }, []);

  const handleAddToCart = (product, delta) => {
    setCart(prev => {
      const current = prev[product.id] || 0;
      const newValue = Math.max(0, Math.min(product.stock, current + delta));
      if (newValue === 0) {
        const { [product.id]: removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [product.id]: newValue };
    });
  };

  const handleDocumentoBlur = async () => {
    if (tipoComprobante === 'boleta' && documento.length === 8) {
      setConsultandoDoc(true);
      try {
        const data = await consultarDNI(documento);
        setClienteNombre(`${data.nombres} ${data.apellidoPaterno} ${data.apellidoMaterno}`);
      } catch (err) {
        alert('Error consultando DNI');
      } finally {
        setConsultandoDoc(false);
      }
    } else if (tipoComprobante === 'factura' && documento.length === 11) {
      setConsultandoDoc(true);
      try {
        const data = await consultarRUC(documento);
        setClienteNombre(data.razonSocial);
        setClienteDireccion(data.direccion);
      } catch (err) {
        alert('Error consultando RUC');
      } finally {
        setConsultandoDoc(false);
      }
    }
  };

  const calcularSubtotal = () => {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const product = products.find(p => p.id === parseInt(id));
      return sum + (product?.precio || 0) * qty;
    }, 0);
  };

  const subtotal = calcularSubtotal();
  const igv = subtotal * 0.18;
  const total = subtotal + igv;
  const totalUSD = tipoCambio ? total / tipoCambio.venta : 0;

  const handleGenerarComprobante = async () => {
    if (Object.keys(cart).length === 0) {
      alert('Agrega productos al carrito');
      return;
    }
    if (!documento || !clienteNombre) {
      alert('Completa los datos del cliente');
      return;
    }

    setGenerando(true);
    try {
      const productosDetalle = Object.entries(cart).map(([id, qty]) => {
        const product = products.find(p => p.id === parseInt(id));
        return {
          nombre: product.nombre,
          cantidad: qty,
          precio_unitario: product.precio
        };
      });

      const response = await fetch('http://localhost:3000/api/boletas/generar-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente_dni: documento,
          cliente_nombre: clienteNombre,
          cliente_direccion: clienteDireccion,
          productos: productosDetalle,
          tipo_moneda: 'PEN'
        })
      });

      if (!response.ok) throw new Error('Error generando PDF');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tipoComprobante}-${documento}.pdf`;
      a.click();

      for (const [id, qty] of Object.entries(cart)) {
        await updateStock(id, qty);
      }

      setCart({});
      setDocumento('');
      setClienteNombre('');
      setClienteDireccion('');
      fetchProducts();
      alert('Comprobante generado exitosamente');
    } catch (err) {
      alert('Error generando comprobante');
    } finally {
      setGenerando(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <h2>Dashboard de Facturación</h2>
        
        <div className="dashboard-grid">
          <div className="products-section">
            <div className="card">
              <h3>Productos Disponibles</h3>
              {loadingProducts ? (
                <p>Cargando productos...</p>
              ) : (
                <div className="products-grid">
                  {products.map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      cantidad={cart[product.id] || 0}
                      onAdd={handleAddToCart}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="invoice-section">
            <div className="card invoice-card">
              <h3>Generar Comprobante</h3>
              
              <div className="form-group">
                <label>Tipo de Comprobante</label>
                <select
                  value={tipoComprobante}
                  onChange={(e) => {
                    setTipoComprobante(e.target.value);
                    setDocumento('');
                    setClienteNombre('');
                    setClienteDireccion('');
                  }}
                  className="input"
                >
                  <option value="boleta">Boleta (DNI)</option>
                  <option value="factura">Factura (RUC)</option>
                </select>
              </div>

              <div className="form-group">
                <label>{tipoComprobante === 'boleta' ? 'DNI' : 'RUC'}</label>
                <input
                  type="text"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                  onBlur={handleDocumentoBlur}
                  maxLength={tipoComprobante === 'boleta' ? '8' : '11'}
                  className="input"
                />
                {consultandoDoc && <p className="help-text">Consultando...</p>}
              </div>

              <div className="form-group">
                <label>{tipoComprobante === 'boleta' ? 'Cliente' : 'Razón Social'}</label>
                <input
                  type="text"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  className="input"
                />
              </div>

              <div className="form-group">
                <label>Dirección</label>
                <input
                  type="text"
                  value={clienteDireccion}
                  onChange={(e) => setClienteDireccion(e.target.value)}
                  className="input"
                />
              </div>

              <div className="totals">
                <div className="total-row">
                  <span>Subtotal:</span>
                  <span>S/ {subtotal.toFixed(2)}</span>
                </div>
                <div className="total-row">
                  <span>IGV (18%):</span>
                  <span>S/ {igv.toFixed(2)}</span>
                </div>
                <div className="total-row total-main">
                  <span>Total PEN:</span>
                  <span>S/ {total.toFixed(2)}</span>
                </div>
                {tipoCambio && (
                  <>
                    <div className="total-row total-usd">
                      <span>Total USD:</span>
                      <span>$ {totalUSD.toFixed(2)}</span>
                    </div>
                    <p className="exchange-rate">T.C: S/ {tipoCambio.venta} por dólar</p>
                  </>
                )}
              </div>

              <button
                onClick={handleGenerarComprobante}
                disabled={generando || Object.keys(cart).length === 0}
                className="btn btn-primary btn-block"
              >
                {generando ? 'Generando...' : 'Generar y Descargar PDF'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== APP PRINCIPAL ====================

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const authData = useAuth();

  useEffect(() => {
    if (!authData.loading && authData.user && currentPage === 'home') {
      setCurrentPage('dashboard');
    }
  }, [authData.loading, authData.user]);

  if (authData.loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Cargando...</p>
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={setCurrentPage} />;
      case 'login':
        return <LoginPage onNavigate={setCurrentPage} onLogin={authData.login} />;
      case 'register':
        return <RegisterPage onNavigate={setCurrentPage} onRegister={authData.register} />;
      case 'dashboard':
        return authData.user ? (
          <>
            <Header user={authData.user} onLogout={() => {
              authData.logout();
              setCurrentPage('home');
            }} />
            <DashboardPage />
          </>
        ) : (
          <HomePage onNavigate={setCurrentPage} />
        );
      default:
        return <HomePage onNavigate={setCurrentPage} />;
    }
  };

  return <div className="app">{renderPage()}</div>;
}