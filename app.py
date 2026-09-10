from flask import Flask, render_template
from flask_cors import CORS
from carros import carros_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(carros_bp)


# pagina inicial
@app.route('/')
def home():
    return render_template('home.html')


if __name__ == '__main__':
    app.run(debug=True)
