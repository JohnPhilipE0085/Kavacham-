from abc import ABC,abstractmethod



class AuthenticationRepository(ABC):

    @abstractmethod
    def authenticate(self,username:str,password:str):
        pass

