// test-api.js
// Script para probar todos los endpoints del backend
// Ejecutar con: node test-api.js

import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:3000';

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(testName) {
  console.log(`\n${colors.cyan}${'='.repeat(50)}${colors.reset}`);
  log(`🧪 Probando: ${testName}`, 'yellow');
  console.log(`${colors.cyan}${'='.repeat(50)}${colors.reset}\n`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ==================== PRUEBAS ====================

async function test1_verificarServidor() {
  logTest('1. Verificar que el servidor está funcionando');
  try {
    const response = await axios.get(`${BASE_URL}/`);
    logSuccess('Servidor funcionando correctamente');
    console.log('Respuesta:', response.data);
    return true;
  } catch (error) {
    logError('Error al conectar con el servidor');
    console.error('Detalles:', error.message);
    return false;
  }
}

async function test2_obtenerProductos() {
  logTest('2. Obtener lista de productos');
  try {
    const response = await axios.get(`${BASE_URL}/products`);
    logSuccess(`Se obtuvieron ${response.data.length} productos`);
    console.log('Productos:', response.data);
    return response.data;
  } catch (error) {
    logError('Error al obtener productos');
    console.error('Detalles:', error.response?.data || error.message);
    return [];
  }
}

async function test3_consultarTipoCambio() {
  logTest('3. Consultar tipo de cambio');
  try {
    const response = await axios.get(`${BASE_URL}/api/tipo-cambio`);
    logSuccess('Tipo de cambio obtenido correctamente');
    console.log('Tipo de cambio:', response.data);
    return true;
  } catch (error) {
    logError('Error al consultar tipo de cambio');
    console.error('Detalles:', error.response?.data || error.message);
    return false;
  }
}

async function test4_registrarUsuario() {
  logTest('4. Registrar nuevo usuario');
  
  const nuevoUsuario = {
    dni: '12345688',
    nombre: 'Lolita',
    apellido: 'Pérez',
    correo: 'juan.perez@test.com',
    contrasena: 'password123'
  };

  try {
    const response = await axios.post(
      `${BASE_URL}/api/auth/register`, 
      nuevoUsuario
    );
    logSuccess('Usuario registrado correctamente');
    console.log('Usuario:', response.data.usuario);
    return nuevoUsuario;
  } catch (error) {
    if (error.response?.data?.error === 'El DNI ya está registrado') {
      log('⚠️  Usuario ya existe (esto es normal en pruebas repetidas)', 'yellow');
      return nuevoUsuario;
    }
    logError('Error al registrar usuario');
    console.error('Detalles:', error.response?.data || error.message);
    return null;
  }
}

async function test5_loginUsuario(usuario) {
  logTest('5. Iniciar sesión con usuario');
  
  if (!usuario) {
    logError('No hay usuario para hacer login');
    return false;
  }

  try {
    const response = await axios.post(
      `${BASE_URL}/api/auth/login`,
      {
        dni: usuario.dni,
        contrasena: usuario.contrasena
      }
    );
    logSuccess('Login exitoso');
    console.log('Usuario logueado:', response.data.usuario);
    return true;
  } catch (error) {
    logError('Error al hacer login');
    console.error('Detalles:', error.response?.data || error.message);
    return false;
  }
}

async function test6_consultarRENIEC() {
  logTest('6. Consultar DNI en RENIEC');
  
  // DNI de prueba (este fallará si no tienes token válido)
  const dniPrueba = '60971269';
  
  try {
    const response = await axios.get(`${BASE_URL}/api/reniec/${dniPrueba}`,{
       headers: {
        'Authorization': `Bearer ${process.env.RENIEC_TOKEN}`
      }
    });
    logSuccess('Consulta RENIEC exitosa');
    console.log('Datos RENIEC:', response.data);
    return true;
  } catch (error) {
    log('⚠️  Error al consultar RENIEC (verifica tu token)', 'yellow');
    console.error('Detalles:', error.response?.data || error.message);
    return false;
  }
}

async function test7_generarBoletaPDF() {
  logTest('7. Generar boleta en PDF');
  
  const datosBoleta = {
    cliente_dni: '87654321',
    cliente_nombre: 'María González López',
    cliente_direccion: 'Av. Arequipa 1234, Lima',
    tipo_moneda: 'PEN',
    productos: [
      {
        nombre: 'Laptop HP Pavilion 15',
        cantidad: 1,
        precio_unitario: 2500.00
      },
      {
        nombre: 'Mouse Logitech MX Master',
        cantidad: 2,
        precio_unitario: 150.00
      },
      {
        nombre: 'Teclado mecánico RGB',
        cantidad: 1,
        precio_unitario: 250.00
      }
    ]
  };

  try {
    const response = await axios.post(
      `${BASE_URL}/api/boletas/generar-pdf`,
      datosBoleta,
      {
        responseType: 'arraybuffer' // Importante para recibir el PDF
      }
    );

    // Guardar el PDF
    const nombreArchivo = `boleta-test-${Date.now()}.pdf`;
    fs.writeFileSync(nombreArchivo, response.data);
    
    logSuccess(`PDF generado y guardado como: ${nombreArchivo}`);
    
    // Calcular y mostrar totales
    const subtotal = datosBoleta.productos.reduce(
      (sum, p) => sum + (p.cantidad * p.precio_unitario), 
      0
    );
    const igv = subtotal * 0.18;
    const total = subtotal + igv;
    
    console.log('\nDetalle de la boleta:');
    console.log(`Subtotal: S/ ${subtotal.toFixed(2)}`);
    console.log(`IGV (18%): S/ ${igv.toFixed(2)}`);
    console.log(`Total: S/ ${total.toFixed(2)}`);
    
    return true;
  } catch (error) {
    logError('Error al generar PDF');
    console.error('Detalles:', error.response?.data || error.message);
    return false;
  }
}

async function test8_actualizarStock() {
  logTest('8. Actualizar stock de producto');
  
  // Primero obtenemos un producto
  try {
    const productos = await axios.get(`${BASE_URL}/products`);
    
    if (productos.data.length === 0) {
      log('⚠️  No hay productos para actualizar stock', 'yellow');
      return false;
    }

    const producto = productos.data[0];
    console.log(`Producto seleccionado: ${producto.nombre}`);
    console.log(`Stock actual: ${producto.stock}`);

    // Actualizar stock (restar 2 unidades)
    const response = await axios.put(
      `${BASE_URL}/api/products/${producto.id}/stock`,
      { cantidad: 2 }
    );

    logSuccess('Stock actualizado correctamente');
    console.log(`Nuevo stock: ${response.data.producto.stock}`);
    return true;
  } catch (error) {
    logError('Error al actualizar stock');
    console.error('Detalles:', error.response?.data || error.message);
    return false;
  }
}

// ==================== EJECUTAR TODAS LAS PRUEBAS ====================

async function ejecutarTodasLasPruebas() {
  console.clear();
  log('\n🚀 INICIANDO PRUEBAS DEL BACKEND', 'cyan');
  log('='.repeat(50), 'cyan');
  
  const resultados = {
    total: 0,
    exitosas: 0,
    fallidas: 0
  };

  // Ejecutar pruebas secuencialmente
  let usuario = null;

  // Prueba 1
  resultados.total++;
  if (await test1_verificarServidor()) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
    logError('\n⛔ El servidor no está corriendo. Inicia el servidor y vuelve a intentar.');
    return;
  }
  await delay(500);

  // Prueba 2
  resultados.total++;
  const productos = await test2_obtenerProductos();
  if (productos.length > 0) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }
  await delay(500);

  // Prueba 3
  resultados.total++;
  if (await test3_consultarTipoCambio()) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }
  await delay(500);

  // Prueba 4
  resultados.total++;
  usuario = await test4_registrarUsuario();
  if (usuario) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }
  await delay(500);

  // Prueba 5
  resultados.total++;
  if (await test5_loginUsuario(usuario)) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }
  await delay(500);

  // Prueba 6
  resultados.total++;
  if (await test6_consultarRENIEC()) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }
  await delay(500);

  // Prueba 7
  resultados.total++;
  if (await test7_generarBoletaPDF()) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }
  await delay(500);

  // Prueba 8
  resultados.total++;
  if (await test8_actualizarStock()) {
    resultados.exitosas++;
  } else {
    resultados.fallidas++;
  }

  // Resumen final
  console.log('\n' + '='.repeat(50));
  log('\n📊 RESUMEN DE PRUEBAS\n', 'cyan');
  console.log(`Total de pruebas: ${resultados.total}`);
  logSuccess(`Exitosas: ${resultados.exitosas}`);
  logError(`Fallidas: ${resultados.fallidas}`);
  
  const porcentaje = ((resultados.exitosas / resultados.total) * 100).toFixed(1);
  console.log(`\nÉxito: ${porcentaje}%\n`);
  
  if (resultados.fallidas === 0) {
    log('🎉 ¡Todas las pruebas pasaron exitosamente!', 'green');
  } else {
    log('⚠️  Algunas pruebas fallaron. Revisa los detalles arriba.', 'yellow');
  }
  
  console.log('='.repeat(50) + '\n');
}

// Ejecutar
ejecutarTodasLasPruebas().catch(error => {
  logError('\n💥 Error fatal en las pruebas:');
  console.error(error);
});