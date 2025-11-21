import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

// Cambia aquí el DNI y RUC de prueba
const DNI_TEST = '60971269';
const RUC_TEST = '20452726999';

async function testReniec() {
  console.log("\n===== PROBANDO RENIEC =====");

  try {
    const response = await axios.get('https://api.decolecta.com/v1/reniec/dni', {
      params: { numero: DNI_TEST },
      headers: {
        'Authorization': `Bearer ${process.env.RENIEC_TOKEN}`
      }
    });

    console.log("Respuesta completa RENIEC:");
    console.log(response.data);
  } catch (err) {
    console.log("Error RENIEC:");
    if (err.response) console.log(err.response.data);
    else console.log(err);
  }
}

async function testSunat() {
  console.log("\n===== PROBANDO SUNAT =====");

  try {
    const response = await axios.get('https://api.decolecta.com/v1/sunat/ruc', {
      params: { numero: RUC_TEST },
      headers: {
        'Authorization': `Bearer ${process.env.SUNAT_TOKEN}`
      }
    });

    console.log("Respuesta completa SUNAT:");
    console.log(response.data);
  } catch (err) {
    console.log("Error SUNAT:");
    if (err.response) console.log(err.response.data);
    else console.log(err);
  }
}

async function runTests() {
  await testReniec();
  await testSunat();
}

runTests();
