from flask import Flask, render_template, request, jsonify
import os
import json

app = Flask(__name__)

# Data file path
DATA_FILE = os.path.join(os.path.dirname(__file__), 'data.json')

# Helper to load data
def load_data():
    if not os.path.exists(DATA_FILE):
        return {"tuition": [], "marks": []}
    with open(DATA_FILE, 'r') as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return {"tuition": [], "marks": []}

# Helper to save data
def save_data(data):
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=4)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/tuition', methods=['GET', 'POST', 'DELETE'])
def tuition():
    data = load_data()
    if request.method == 'GET':
        return jsonify(data.get("tuition", []))
    
    if request.method == 'POST':
        new_class = request.json
        # Generate a simple ID
        new_class['id'] = len(data.get("tuition", [])) + 1
        # Check if ID already exists, if so increment
        existing_ids = [c['id'] for c in data.get("tuition", [])]
        while new_class['id'] in existing_ids:
            new_class['id'] += 1
            
        data.setdefault("tuition", []).append(new_class)
        save_data(data)
        return jsonify({"message": "Class added", "class": new_class}), 201

    if request.method == 'DELETE':
        class_id = request.args.get('id', type=int)
        data["tuition"] = [c for c in data.get("tuition", []) if c.get('id') != class_id]
        save_data(data)
        return jsonify({"message": "Class deleted"}), 200

@app.route('/api/marks', methods=['GET', 'POST'])
def marks():
    data = load_data()
    if request.method == 'GET':
        return jsonify(data.get("marks", {}))
    
    if request.method == 'POST':
        new_marks = request.json
        data["marks"] = new_marks # Overwrite marks for simplicity or merge as needed
        save_data(data)
        return jsonify({"message": "Marks saved"}), 201

if __name__ == '__main__':
    app.run(debug=True, port=5001)
