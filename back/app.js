import express from 'express';  
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import axios from 'axios';
import PDFDocument from 'pdfkit';

import { createClient } from '@supabase/supabase-js';

//cargar desde .env
dotenv.config();

const app = express();
const PORT = 3000;

//conectar a supabase
const supabaseUrl = 'https://ifjaqmwdyufjyaqbibhi.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);  

const corsOptions = {
  origin: 'http://localhost:5173',
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'back funcionandoo' });
});

// ==================== APIs EXTERNAS ====================

// CONSULTA A RENIEC
app.get('/api/reniec/:dni', async (req, res) => {
  const { dni } = req.params;
  

  if (!/^\d{8}$/.test(dni)) {
    return res.status(400).json({ error: 'DNI debe tener 8 dígitos' });
  }

  try {
    const response = await axios.get(`https://api.decolecta.com/v1/reniec/dni`, {
      params: { numero: dni },
      headers: {
        'Authorization': `Bearer ${process.env.RENIEC_TOKEN}`
      }
    });

    res.json({
      nombres: response.data.firstName,
      apellidoPaterno: response.data.first_last_name,
      apellidoMaterno: response.data.second_last_name,
      dni: response.data.document_number
    });
  } catch (error) {
    console.error('Error consultando RENIEC:', error);
    res.status(500).json({ error: 'Error al consultar DNI en RENIEC' });
  }
});

// Consultar RUC en SUNAT
app.get('/api/sunat/:ruc', async (req, res) => {
  const { ruc } = req.params;
  
  if (!/^\d{11}$/.test(ruc)) {
    return res.status(400).json({ error: 'RUC debe tener 11 dígitos' });
  }

  try {
    const response = await axios.get(`https://api.decolecta.com/v1/sunat/ruc`, {
      params: { numero: ruc },
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.RENIEC_TOKEN}`
      }
    });

    res.json({
      ruc: response.data.numero_documento,
      razonSocial: response.data.razon_social,
      direccion: response.data.direccion,
      estado: response.data.estado
    });
  } catch (error) {
    console.error('Error consultando SUNAT:', error);
    res.status(500).json({ error: 'Error al consultar RUC en SUNAT' });
  }
});

// Tipo de cambio
app.get('/api/tipo-cambio', async (req, res) => {
  try {
    const response = await axios.get('https://api.decolecta.com/v1/tipo-cambio/sunat', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.RENIEC_TOKEN}` 
      }
    });

    res.json({
      compra: response.data.buy_price,
      venta: response.data.sell_price,
      fecha: response.data.date
    });
  } catch (error) {
    console.error('Error obteniendo tipo de cambio:', error);
    res.status(500).json({ error: 'Error al obtener tipo de cambio' });
  }
});

// ==================== AUTENTICACIÓN ====================

// Registro
app.post('/api/auth/register', async (req, res) => {
  const { dni, correo, contrasena, nombre, apellido } = req.body;

  if (!dni || !correo || !contrasena) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }

  if (!/^\d{8}$/.test(dni)) {
    return res.status(400).json({ error: 'DNI debe tener 8 dígitos' });
  }

  try {
    const { data: existingUser } = await supabase
      .from('Usuarios')
      .select('dni')
      .eq('dni', dni)
      .single();

    if (existingUser) {
      return res.status(400).json({ error: 'El DNI ya está registrado' });
    }

    const hashedPassword = await bcrypt.hash(contrasena, 10);

    const { data, error } = await supabase
      .from('Usuarios')
      .insert([
        {
          dni,
          nombre,
          apellido,
          correo,
          contrasena: hashedPassword
        }
      ])
      .select()
      .single();

    if (error) throw error;

    delete data.contrasena;

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      usuario: data
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { dni, contrasena } = req.body;

  if (!dni || !contrasena) {
    return res.status(400).json({ error: 'DNI y contraseña son requeridos' });
  }

  try {
    const { data: usuario, error } = await supabase
      .from('Usuarios')
      .select('*')
      .eq('dni', dni)
      .single();

    if (error || !usuario) {
      return res.status(401).json({ error: 'DNI o contraseña incorrectos' });
    }

    const passwordMatch = await bcrypt.compare(contrasena, usuario.contrasena);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'DNI o contraseña incorrectos' });
    }

    delete usuario.contrasena;

    res.json({
      message: 'Login exitoso',
      usuario
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// ==================== PRODUCTOS ====================

// Consulta a supabase - Obtener todos los productos
app.get('/products', async (req, res) => {
  const { data, error } = await supabase
    .from('Productos')
    .select('*');
    
  if (error) {
    console.log("Error obteniendo productos");
    console.error(error);
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

// Eliminar producto (al momento de generar boleta)
app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const { error } = await supabase
      .from('Productos')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ message: 'Producto eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando producto:', error);
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

// Actualizar stock de producto
app.put('/api/products/:id/stock', async (req, res) => {
  const { id } = req.params;
  const { cantidad } = req.body;

  try {
    // Obtener el producto actual
    const { data: producto, error: getError } = await supabase
      .from('Productos')
      .select('stock')
      .eq('id', id)
      .single();

    if (getError) throw getError;

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Calcular nuevo stock
    const nuevoStock = producto.stock - cantidad;

    if (nuevoStock < 0) {
      return res.status(400).json({ error: 'Stock insuficiente' });
    }

    // Actualizar stock
    const { data, error: updateError } = await supabase
      .from('Productos')
      .update({ stock: nuevoStock })
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({
      message: 'Stock actualizado correctamente',
      producto: data
    });
  } catch (error) {
    console.error('Error actualizando stock:', error);
    res.status(500).json({ error: 'Error al actualizar stock' });
  }
});

// ==================== USUARIOS ====================

// Obtener usuarios
app.get('/users', async (req, res) => {
  const { data, error } = await supabase
    .from('Usuarios')
    .select('*');
    
  if (error) {
    console.log("Error obteniendo productos");
    console.error(error);
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});
app.get('/api/users/:dni', async (req, res) => {
  const { dni } = req.params;

  try {
    const { data, error } = await supabase
      .from('Usuarios')
      .select('dni, nombre, apellido, correo')
      .eq('dni', dni)
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json(data);
  } catch (error) {
    console.error('Error obteniendo usuario:', error);
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
});

// ==================== BOLETAS ====================

// Generar PDF de boleta 
app.post('/api/boletas/generar-pdf', async (req, res) => {
  const { 
    cliente_dni,
    cliente_nombre,
    cliente_direccion,
    productos, // Array de { nombre, cantidad, precio_unitario }
    tipo_moneda // 'PEN' o 'USD'
  } = req.body;

  // Validaciones
  if (!cliente_dni || !cliente_nombre || !productos || productos.length === 0) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }

  try {
    // Calcular totales
    let subtotal = 0;
    productos.forEach(item => {
      subtotal += item.cantidad * item.precio_unitario;
    });

    const igv = subtotal * 0.18; // IGV 18%
    const total = subtotal + igv;

    // Crear PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    // Configurar headers para descarga
    const fecha = new Date();
    const nombreArchivo = `boleta-${cliente_dni}-${fecha.getTime()}.pdf`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${nombreArchivo}`);

    // Pipe el PDF a la respuesta
    doc.pipe(res);

    // ===== ENCABEZADO =====
    doc.fontSize(22)
       .font('Helvetica-Bold')
       .text('BOLETA DE VENTA', { align: 'center' })
       .moveDown(0.5);

    doc.fontSize(10)
       .font('Helvetica')
       .text(`N° ${fecha.getTime().toString().slice(-8)}`, { align: 'center' })
       .moveDown(2);

    // ===== DATOS DE LA EMPRESA =====
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .text('TU EMPRESA S.A.C.')
       .font('Helvetica')
       .fontSize(10)
       .text('RUC: 20123456789')
       .text('Dirección: Av. Principal 123, Lima, Perú')
       .text('Teléfono: (01) 123-4567')
       .text('Email: contacto@tuempresa.com')
       .moveDown(2);

    // Línea separadora
    doc.moveTo(50, doc.y)
       .lineTo(550, doc.y)
       .stroke()
       .moveDown();

    // ===== DATOS DEL CLIENTE =====
    doc.fontSize(11)
       .font('Helvetica-Bold')
       .text('DATOS DEL CLIENTE')
       .moveDown(0.5);

    doc.fontSize(10)
       .font('Helvetica')
       .text(`Cliente: ${cliente_nombre}`)
       .text(`DNI: ${cliente_dni}`)
       .text(`Dirección: ${cliente_direccion || 'N/A'}`)
       .text(`Fecha: ${fecha.toLocaleDateString('es-PE', { 
         year: 'numeric', 
         month: 'long', 
         day: 'numeric' 
       })}`)
       .text(`Hora: ${fecha.toLocaleTimeString('es-PE')}`)
       .moveDown(2);

    // ===== TABLA DE PRODUCTOS =====
    const tableTop = doc.y;
    const itemX = 50;
    const descX = 100;
    const cantX = 350;
    const precioX = 420;
    const totalX = 490;

    // Headers de la tabla
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .text('ITEM', itemX, tableTop)
       .text('DESCRIPCIÓN', descX, tableTop)
       .text('CANT.', cantX, tableTop)
       .text('P. UNIT.', precioX, tableTop)
       .text('TOTAL', totalX, tableTop);

    // Línea debajo de headers
    doc.moveTo(itemX, tableTop + 15)
       .lineTo(550, tableTop + 15)
       .stroke();

    // Detalles de productos
    doc.font('Helvetica');
    let y = tableTop + 25;
    const simbolo = tipo_moneda === 'USD' ? '$' : 'S/';

    productos.forEach((item, index) => {
      const itemTotal = item.cantidad * item.precio_unitario;
      
      doc.fontSize(9)
         .text(String(index + 1), itemX, y)
         .text(item.nombre, descX, y, { width: 230, ellipsis: true })
         .text(String(item.cantidad), cantX, y)
         .text(`${simbolo} ${item.precio_unitario.toFixed(2)}`, precioX, y)
         .text(`${simbolo} ${itemTotal.toFixed(2)}`, totalX, y);

      y += 20;
      
      // Si la página se llena, crear nueva página
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
    });

    // Línea antes de totales
    y += 10;
    doc.moveTo(350, y)
       .lineTo(550, y)
       .stroke();

    y += 15;

    // ===== TOTALES =====
    const totalesX = 380;

    doc.fontSize(10)
       .font('Helvetica')
       .text('Subtotal:', totalesX, y)
       .text(`${simbolo} ${subtotal.toFixed(2)}`, 490, y);

    y += 20;
    doc.text('IGV (18%):', totalesX, y)
       .text(`${simbolo} ${igv.toFixed(2)}`, 490, y);

    y += 25;
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .text('TOTAL:', totalesX, y)
       .text(`${simbolo} ${total.toFixed(2)}`, 490, y);

    // ===== PIE DE PÁGINA =====
    const footerY = 720;
    
    doc.fontSize(8)
       .font('Helvetica')
       .text('─────────────────────────────────────────────────────────────', 50, footerY, { align: 'center' })
       .moveDown(0.5)
       .text('¡Gracias por su compra!', { align: 'center' })
       .text('www.tuempresa.com | contacto@tuempresa.com', { align: 'center' });

    // Finalizar PDF
    doc.end();

  } catch (error) {
    console.error('Error generando PDF:', error);
    res.status(500).json({ error: 'Error al generar PDF de boleta' });
  }
});

// ==================== SERVIDOR ====================

app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
  console.log(` http://localhost:${PORT}`);
});