n = int(input("Enter a Number: "))

if n % 2 == 0:
     print("it is even")
else :
    print("it is odd")
    
    
    
for i in range(1,6):
    for j in range(i):
        print("*", end="")
    print()

a=int(input("Enter a number:"))
b=int(input("Enter a number:"))
c=int(input("Enter a number:"))

if a>=b and a>=c:
    print("Largest is:",a)
elif b>=a and b>=c:
    print("Largest is :",b)
else:
    print("Largest is :",c)

a = [30,10,20]

a.append(70)
print(a)

a.remove(30)
print(a)

a.sort()
print(a)

