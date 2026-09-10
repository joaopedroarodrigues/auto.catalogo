import os
import uuid
from flask import Blueprint, request, jsonify, current_app
import dados

carros_bp = Blueprint('carros', __name__)

EXTENSOES_PERMITIDAS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}


def extensao_permitida(nome_arquivo):
    return '.' in nome_arquivo and \
           nome_arquivo.rsplit('.', 1)[1].lower() in EXTENSOES_PERMITIDAS


# listar todos
@carros_bp.route('/api/carros', methods=['GET'])
def listar_carros():
    return jsonify(dados.carros), 200


# busca id
@carros_bp.route('/api/carros/<int:carro_id>', methods=['GET'])
def obter_carro(carro_id):
    carro = next((c for c in dados.carros if c['id'] == carro_id), None)

    if carro is None:
        return jsonify({'erro': 'Carro não encontrado'}), 404

    return jsonify(carro), 200


# criar
@carros_bp.route('/api/carros', methods=['POST'])
def adicionar_carro():
    # Aceita multipart/form-data (com imagem) ou application/json (sem imagem)
    if request.content_type and 'multipart/form-data' in request.content_type:
        marca       = request.form.get('marca', '').strip()
        modelo      = request.form.get('modelo', '').strip()
        ano         = request.form.get('ano')
        potencia_cv = request.form.get('potencia_cv')
        arquivo     = request.files.get('imagem')
    else:
        body = request.get_json() or {}
        marca       = body.get('marca', '').strip()
        modelo      = body.get('modelo', '').strip()
        ano         = body.get('ano')
        potencia_cv = body.get('potencia_cv')
        arquivo     = None

    # validação dos campos obrigatórios
    erros = []
    if not marca:       erros.append('marca')
    if not modelo:      erros.append('modelo')
    if ano is None:     erros.append('ano')
    if potencia_cv is None: erros.append('potencia_cv')
    if erros:
        return jsonify({'erro': f"Campos obrigatórios faltando: {', '.join(erros)}"}), 400

    # salvar imagem, se enviada
    caminho_imagem = None
    if arquivo and arquivo.filename:
        if not extensao_permitida(arquivo.filename):
            return jsonify({'erro': 'Formato de imagem não suportado. Use png, jpg, jpeg, webp ou gif.'}), 400

        ext = arquivo.filename.rsplit('.', 1)[1].lower()
        nome_arquivo = f"{uuid.uuid4().hex}.{ext}"
        pasta_uploads = os.path.join(current_app.root_path, 'static', 'uploads')
        os.makedirs(pasta_uploads, exist_ok=True)
        arquivo.save(os.path.join(pasta_uploads, nome_arquivo))
        caminho_imagem = f'/static/uploads/{nome_arquivo}'

    novo_carro = {
        'id':          dados.proximo_id,
        'marca':       marca,
        'modelo':      modelo,
        'ano':         int(ano),
        'potencia_cv': int(potencia_cv),
        'imagem':      caminho_imagem
    }

    dados.carros.append(novo_carro)
    dados.proximo_id += 1

    return jsonify(novo_carro), 201


# atualizar imagem do carro
@carros_bp.route('/api/carros/<int:carro_id>/imagem', methods=['POST'])
def atualizar_imagem(carro_id):
    carro = next((c for c in dados.carros if c['id'] == carro_id), None)
    if carro is None:
        return jsonify({'erro': 'Carro não encontrado'}), 404

    arquivo = request.files.get('imagem')
    if not arquivo or not arquivo.filename:
        return jsonify({'erro': 'Nenhuma imagem enviada'}), 400

    if not extensao_permitida(arquivo.filename):
        return jsonify({'erro': 'Formato não suportado. Use png, jpg, jpeg, webp ou gif.'}), 400

    ext = arquivo.filename.rsplit('.', 1)[1].lower()
    nome_arquivo = f"{uuid.uuid4().hex}.{ext}"
    pasta_uploads = os.path.join(current_app.root_path, 'static', 'uploads')
    os.makedirs(pasta_uploads, exist_ok=True)

    # Apagar imagem antiga, se existir
    if carro.get('imagem'):
        antiga = os.path.join(current_app.root_path, carro['imagem'].lstrip('/'))
        if os.path.exists(antiga):
            os.remove(antiga)

    arquivo.save(os.path.join(pasta_uploads, nome_arquivo))
    carro['imagem'] = f'/static/uploads/{nome_arquivo}'

    return jsonify(carro), 200


# editar dados do carro
@carros_bp.route('/api/carros/<int:carro_id>', methods=['PUT'])
def editar_carro(carro_id):
    dados_recebidos = request.get_json()

    if not dados_recebidos:
        return jsonify({'erro': 'Nenhum dado enviado'}), 400

    carro = next((c for c in dados.carros if c['id'] == carro_id), None)
    if carro is None:
        return jsonify({'erro': 'Carro não encontrado'}), 404

    carro['marca']       = dados_recebidos.get('marca',       carro['marca'])
    carro['modelo']      = dados_recebidos.get('modelo',      carro['modelo'])
    carro['ano']         = dados_recebidos.get('ano',         carro['ano'])
    carro['potencia_cv'] = dados_recebidos.get('potencia_cv', carro['potencia_cv'])

    return jsonify(carro), 200


# deletar
@carros_bp.route('/api/carros/<int:carro_id>', methods=['DELETE'])
def deletar_carro(carro_id):
    carro = next((c for c in dados.carros if c['id'] == carro_id), None)
    if carro is None:
        return jsonify({'erro': 'Carro não encontrado'}), 404

    # apagar imagem do disco ao deletar o carro
    if carro.get('imagem'):
        caminho = os.path.join(current_app.root_path, carro['imagem'].lstrip('/'))
        if os.path.exists(caminho):
            os.remove(caminho)

    dados.carros.remove(carro)
    return jsonify({'mensagem': 'Carro deletado com sucesso'}), 200