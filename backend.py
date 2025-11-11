from fastapi import FastAPI, Request
from pydantic import BaseModel
import uvicorn
app = FastAPI()
class Message(BaseModel):
    text: str
    

@app.route("/analyze", methods=['POST']) 
def analyze_data():
    data = request.json
    # perform analysis on data 
@app.route("/get_data", methods=['GET']

__name__ == "__main__":
uvicorn.run(app, host="localhost", port=8000)