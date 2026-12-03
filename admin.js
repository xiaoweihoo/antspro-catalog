let data = { meta: { brand: 'ANTSPRO', title: '滑雪装备图册', subtitle: '26/27 雪季系列', categories: [] }, products: [] };
let editingId = null;

async function init() {
  data = await (await fetch('data/products.json')).json();
  // 填充分类下拉
  const sel = document.getElementById('f_category');
  sel.innerHTML = data.meta.categories.map(c => `<option value="${c.id}">${c.name}（${c.en}）</option>`).join('');
  renderList();
}

function renderList() {
  const tbody = document.getElementById('list');
  document.getElementById('count').textContent = data.products.length;
  const catName = id => {
    const c = data.meta.categories.find(x => x.id === id);
    return c ? c.name : id;
  };
  tbody.innerHTML = `
    <tr><th>图</th><th>名称</th><th>分类</th><th>价格</th><th>状态</th><th>操作</th></tr>
    ${data.products.map(p => `
      <tr>
        <td><img class="thumb" src="${p.image}" alt=""></td>
        <td>${p.name}</td>
        <td>${catName(p.category)}</td>
        <td>${p.currency === 'CNY' ? '¥' : '$'}${p.price}</td>
        <td>${p.status === 'soldout' ? '售罄' : '在售'}</td>
        <td class="actions">
          <button onclick="editProduct('${p.id}')">编辑</button>
          <button class="danger" onclick="delProduct('${p.id}')">删除</button>
        </td>
      </tr>`).join('')}`;
}

function addProduct() {
  editingId = null;
  document.getElementById('editorTitle').textContent = '新增产品';
  clearForm();
  document.getElementById('editor').style.display = 'block';
  window.scrollTo(0, document.getElementById('editor').offsetTop);
}

function editProduct(id) {
  editingId = id;
  const p = data.products.find(x => x.id === id);
  if (!p) return;
  document.getElementById('editorTitle').textContent = '编辑产品：' + p.name;
  document.getElementById('f_name').value = p.name || '';
  document.getElementById('f_en').value = p.en || '';
  document.getElementById('f_series').value = p.series || '';
  document.getElementById('f_category').value = p.category;
  document.getElementById('f_price').value = p.price;
  document.getElementById('f_currency').value = p.currency || 'CNY';
  document.getElementById('f_status').value = p.status || 'active';
  document.getElementById('f_sizes').value = (p.sizes || []).join(',');
  document.getElementById('f_image').value = p.image || '';
  document.getElementById('f_tags').value = (p.tags || []).join(',');
  document.getElementById('f_texture').value = p.texture || '';
  document.getElementById('f_desc').value = p.desc || '';
  document.getElementById('editor').style.display = 'block';
  window.scrollTo(0, document.getElementById('editor').offsetTop);
}

function clearForm() {
  ['f_name','f_en','f_series','f_price','f_sizes','f_image','f_tags','f_texture','f_desc'].forEach(id => document.getElementById(id).value = '');
}

function cancelEdit() {
  document.getElementById('editor').style.display = 'none';
  editingId = null;
}

function saveProduct() {
  const name = document.getElementById('f_name').value.trim();
  const price = parseFloat(document.getElementById('f_price').value);
  const category = document.getElementById('f_category').value;
  if (!name || isNaN(price) || !category) {
    alert('请填写产品名、分类和价格');
    return;
  }
  const obj = {
    name,
    en: document.getElementById('f_en').value.trim(),
    series: document.getElementById('f_series').value.trim(),
    category,
    price,
    currency: document.getElementById('f_currency').value,
    status: document.getElementById('f_status').value,
    sizes: document.getElementById('f_sizes').value.split(',').map(s => s.trim()).filter(Boolean),
    image: document.getElementById('f_image').value.trim() || 'images/placeholder.svg',
    tags: document.getElementById('f_tags').value.split(',').map(s => s.trim()).filter(Boolean),
    texture: document.getElementById('f_texture').value.trim(),
    desc: document.getElementById('f_desc').value.trim(),
  };

  if (editingId) {
    const i = data.products.findIndex(x => x.id === editingId);
    if (i >= 0) { obj.id = editingId; data.products[i] = obj; }
  } else {
    obj.id = 'p' + Date.now();
    data.products.push(obj);
  }
  renderList();
  cancelEdit();
}

function delProduct(id) {
  if (!confirm('确定删除该产品？')) return;
  data.products = data.products.filter(x => x.id !== id);
  renderList();
}

function exportJson() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'products.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importJson() { document.getElementById('importFile').click(); }

function doImport(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      data = JSON.parse(e.target.result);
      renderList();
      alert('导入成功');
    } catch (err) {
      alert('导入失败：' + err.message);
    }
  };
  reader.readAsText(file);
  input.value = '';
}

init();
