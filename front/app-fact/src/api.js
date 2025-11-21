export const api = async () =>{
    const response = await fetch ('http://localhost:3000');
    const data = response.json();
    return data;
}   